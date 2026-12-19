import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import app from "../server/app.js";
import User from "../server/models/user.model.js";
import Story from "../server/models/stories.model.js";

process.env.JWT_SECRET = randomUUID();
process.env.NODE_ENV = "development";
let server, base, alice, bob, story;
const slides = Array.from({ length: 3 }, (_, i) => ({
    heading: "Slide " + i, description: "Introduction", category: "food", imageUrl: "/cover.jpg",
}));

before(async () => {
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    base = "http://127.0.0.1:" + server.address().port + "/api/";
});
after(() => server.close());

function session(user, expiresIn = "1h") {
    return "jwt=" + jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn });
}

async function request(path, cookie = "", method = "GET", body) {
    const response = await fetch(base + path, {
        method, headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie") };
}

beforeEach(t => {
    alice = new User({ username: "alice" });
    bob = new User({ username: "bob" });
    story = new Story({ addedBy: alice.id, slides, likes: [bob._id], bookmarks: [bob._id] });
    t.mock.method(User, "findById", id => ({ select: () => [alice, bob].find(u => u.id === id) }));
    t.mock.method(Story, "findById", id => id === story.id ? story : null);
});

test("registration, login and logout use a cookie and never return the password", async t => {
    const credentials = { username: "alice", password: randomUUID() };
    t.mock.method(User, "create", input => Object.assign(alice, input));
    t.mock.method(User, "findOne", () => alice);
    const result = await request("auth/register", "", "POST", credentials);
    assert.equal(result.status, 201);
    assert.match(result.cookie, /HttpOnly/);
    assert.equal(result.data.password, undefined);
    assert.notEqual(alice.password, credentials.password);
    const login = await request("auth/login", "", "POST", credentials);
    assert.equal(login.status, 200);
    const cookie = login.cookie.split(";")[0];
    assert.equal((await request("auth/load", cookie)).data.username, "alice");
    assert.match((await request("auth/logout", cookie, "POST")).cookie, /^jwt=;/);
});

test("missing, malformed and expired cookies require sign-in", async () => {
    for (const cookie of ["", "jwt=bad", session(alice, -10)]) {
        assert.equal((await request("story/mybookmark", cookie)).status, 401);
    }
    assert.equal((await request("auth/load/bob", session(alice))).status, 403);
});

test("creation uses the session and rejects incomplete slides", async t => {
    t.mock.method(Story, "create", data => new Story(data));
    const create = slides => request("story/create", session(alice), "POST", { addedBy: bob.id, slides });
    assert.equal((await create([{}])).status, 400);
    const result = await create(slides);
    assert.equal(result.status, 201);
    assert.equal(result.data.story.addedBy, alice.id);
});

test("only the author can edit and edits cannot transfer ownership", async t => {
    const save = t.mock.method(story, "save", async () => story);
    const edit = user => request("story/update/" + story.id, session(user), "PUT", { addedBy: bob.id, slides });
    assert.equal((await edit(bob)).status, 403);
    assert.equal(save.mock.callCount(), 0);
    assert.equal((await edit(alice)).status, 200);
    assert.equal(story.addedBy, alice.id);
    assert.equal(save.mock.callCount(), 1);
});

test("public stories hide reaction lists and private flags use the current session", async () => {
    const path = "story/getById/" + story.id;
    const result = await request(path);
    assert.equal(result.data.totalLikes, 1);
    assert.equal(result.data.story.bookmarks, undefined);
    assert.equal(result.data.story.likes, undefined);
    assert.equal((await request(path + "?userId=" + bob.id)).status, 401);
    const detail = await request(path + "?userId=" + bob.id, session(alice));
    assert.equal(detail.data.bookmarked, false);
    assert.equal(detail.data.liked, false);
});

test("bookmark feed ignores a different account in the query", async t => {
    alice.bookmarks.push(story._id);
    t.mock.method(Story, "find", filter => {
        assert.deepEqual(filter._id.$in, alice.bookmarks);
        return { sort: () => [story] };
    });
    const result = await request("story/mybookmark?userId=" + bob.id, session(alice));
    assert.equal(result.data.bookmarks[0]._id, story.id);
});

for (const action of ["like", "bookmark"]) {
    test(action + " is repeatable and ignores a different account in the body", async t => {
        const field = action + "s";
        for (const [model, doc, other] of [[User, alice, story], [Story, story, alice]]) {
            t.mock.method(model, "findByIdAndUpdate", (id, update) => {
                assert.equal(String(id), doc.id);
                assert.deepEqual(update, { $addToSet: { [field]: other._id } });
                doc[field].addToSet(other._id);
                return doc;
            });
        }
        for (let i = 0; i < 2; i++) {
            const result = await request("story/" + action + "/" + story.id, session(alice), "PUT", { userId: bob.id });
            assert.equal(result.status, 200);
        }
        assert.equal(alice[field].length, 1);
        assert.equal(story[field].length, 2);
    });
}

test("invalid feed queries and database failures return JSON errors", async t => {
    assert.equal((await request("story/getAll?page=0")).status, 400);
    assert.equal((await request("story/getAll?category[]=food")).status, 400);
    t.mock.method(Story, "find", () => { throw new Error("Private detail"); });
    const result = await request("story/getAll?category=food");
    assert.equal(result.status, 500);
    assert.equal(result.data.error, "Internal server error");
});
