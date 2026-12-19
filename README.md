# Swiptroy story API

Express and MongoDB service for the [story client](https://github.com/sanketpatel32/swiptroyFrontend). It serves JSON. Run the client separately and proxy `/api` to this service.

## Local setup

Use Node.js 24 and a separate MongoDB development database. Copy `.env.example` to `.env` in the repository root, set `MONGO_DB_URI` and generate a private `JWT_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep the resulting value local. Use `NODE_ENV=development` for HTTP on localhost. Use HTTPS and `NODE_ENV=production` when hosting.

```sh
npm ci
npm test
npm start
```

The API listens on port 8000 after MongoDB connects. Open `http://localhost:8000/check` to confirm startup. Use `npm run dev` for automatic restart. Tests use loopback HTTP, real cookie signing and password hashing, and simulated database operations. They require no running database.

## Working with stories

- Use a single browser origin. Forward `/api` to the server and preserve cookies. Cross-site clients cannot use the strict session cookie.
- Register or sign in at `POST /api/auth/register` or `POST /api/auth/login` with a JSON body containing `username` and `password`. Read the current profile at `GET /api/auth/load`. Use `POST /api/auth/logout` to clear the cookie.
- Read `GET /api/story/getAll?category=food&page=1`. Each page increases the visible count by four up to 100. The default category groups the results by topic.
- Send a `slides` array to `POST /api/story/create` or `PUT /api/story/update/:id`. Each story needs three to six slides with a heading, description, imageUrl and category. Choose `food`, `health and fitness`, `travel`, `movie` or `education`. Only the author can edit.
- Use `PUT /api/story/like/:id`, `PUT /api/story/bookmark/:id` and `GET /api/story/mybookmark` with the session cookie. Repeating a like or bookmark keeps a single entry. If a write stops midway, repeat the request to finish both records.
- Public stories show the number of likes and omit account lists. Clients should read reaction flags from their own profile. Old `userId` and `addedBy` inputs cannot select a different account for writes.
