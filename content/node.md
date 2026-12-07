## @Q node-01 | Node.js + Express + MongoDB | descriptive | 18 | userController vs authController
### Question
Explain the difference between the responsibilities of the userController and authController files, and why moving registerUser improves code organization.
### Answer
**Introduction.** In an Express + MongoDB (Mongoose) project, controllers hold the *request-handling logic* that routes call. Splitting them by responsibility follows the **Single Responsibility Principle** and the MVC pattern.

**authController.js (authentication / identity)**
- Proves *who you are* and issues credentials: `registerUser` (create account, hash password with bcrypt), `loginUser` (verify password with `bcrypt.compare`, sign a JWT).
- Deals with passwords, tokens, and cookies/headers; its output is usually a token.
- Routes: `POST /api/auth/register`, `POST /api/auth/login`.

**userController.js (user resource management / CRUD)**
- Manages user *data* once the user exists: `getUsers` (with pagination), `getUserById`, `updateUser`, `deleteUser`.
- Usually protected by auth middleware; works with `findById`, `findByIdAndUpdate`, `findByIdAndDelete`.
- Routes: `GET/PUT/DELETE /api/users/:id`.

| Aspect | authController | userController |
|---|---|---|
| Concern | Authentication (register, login, token) | User profile CRUD |
| Key libs | bcrypt, jsonwebtoken | Mongoose model methods |
| Access | Mostly public | Mostly protected (JWT) |
| Output | Token / created account | User documents |

**Why move `registerUser` into authController**
1. *Cohesion*: registration creates credentials, so it belongs with login and token logic, not with profile CRUD.
2. *Maintainability*: a change in hashing or token policy touches one file.
3. *Security isolation*: bcrypt/JWT code lives in one place and can be reviewed/audited easily.
4. *Cleaner routes*: `authRoutes.js` imports only auth handlers; `userRoutes.js` imports only user handlers.
5. *Testability and team work*: separate files can be unit-tested and edited in parallel with fewer merge conflicts.

```js
// controllers/authController.js
const bcrypt = require('bcrypt'); const jwt = require('jsonwebtoken'); const User = require('../models/User');
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already used' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    res.status(201).json({ id: user._id, name: user.name, email: user.email });
  } catch (e) { res.status(500).json({ message: e.message }); }
};
```

**Conclusion.** authController answers "who are you?", userController answers "what can be done with user records?". Moving `registerUser` gives high cohesion, low coupling, and easier maintenance.

## @Q node-02 | Node.js + Express + MongoDB | descriptive | 15 | fs.stat() vs fs.access()
### Question
Explain the differences between fs.stat() and fs.access() methods in terms of their purposes and the information they provide about files or directories.
### Answer
**Introduction.** Both belong to Node's `fs` module and work on paths, but they answer different questions.

**fs.access(path, [mode], callback)**
- *Purpose*: check whether the path exists and whether the process has the requested **permission**.
- Modes: `fs.constants.F_OK` (exists, default), `R_OK` (readable), `W_OK` (writable), `X_OK` (executable).
- *Information given*: none about the file itself. The callback gets only `err`; if `err` is null the check passed, otherwise it failed (ENOENT = missing, EACCES = no permission).

```js
const fs = require('fs');
fs.access('./private.txt', fs.constants.R_OK, (err) => {
  console.log(err ? 'Access Failed' : 'File is readable');
});
```

**fs.stat(path, callback)**
- *Purpose*: obtain **metadata** about a file or directory.
- Callback receives `(err, stats)`; the `fs.Stats` object has `size` (bytes), `mtime/ctime/atime/birthtime`, `mode`, `uid/gid`, and methods `isFile()`, `isDirectory()`, `isSymbolicLink()`.
- It fails with `ENOENT` if the path does not exist, so it can double as an existence check, but it does not test permissions.

```js
fs.stat('./notes.txt', (err, stats) => {
  if (err) return console.error(err.message);
  console.log(stats.isFile(), stats.isDirectory(), stats.size, stats.mtime);
});
```

| | fs.access() | fs.stat() |
|---|---|---|
| Question answered | "Can I reach / read / write it?" | "What is it and what are its details?" |
| Returns | Only error or no error | `Stats` object |
| Permission test | Yes (R/W/X) | No |
| Type / size / dates | No | Yes |

**Notes.** Prefer the promise forms `fs.promises.access/stat`. Calling `access` and then opening the file creates a race condition (TOCTOU); better to open the file directly and handle the error.

**Conclusion.** Use `access` for permission/existence checks and `stat` when you need details such as size, type and timestamps.

## @Q node-03 | Node.js + Express + MongoDB | descriptive | 15 | Pagination: page, limit, skip
### Question
Describe how the math table for page, limit, and skip works, explaining the formula skip = (page - 1) * limit with multiple examples.
### Answer
**Introduction.** Pagination returns a large collection in small chunks. The client sends `?page=2&limit=10`; the server converts this into a MongoDB `skip` (how many documents to jump over) and `limit` (how many to return).

**Formula.** `skip = (page - 1) × limit`. Pages are 1-indexed, and the first page must skip nothing, so we subtract 1 from the page number before multiplying by the page size.

**Math table (limit = 10)**
| page | skip = (page-1)×limit | Documents returned (1-based positions) |
|---|---|---|
| 1 | 0 | 1 – 10 |
| 2 | 10 | 11 – 20 |
| 3 | 20 | 21 – 30 |
| 5 | 40 | 41 – 50 |

**More examples**
- `page=4, limit=5` → skip = 3×5 = 15 → documents 16–20.
- `page=3, limit=25` → skip = 2×25 = 50 → documents 51–75.
- `page=1, limit=7` → skip = 0 → documents 1–7.

**Total pages.** `totalPages = Math.ceil(totalDocs / limit)`; e.g. 53 users with limit 10 gives 6 pages, and page 6 returns only 3 documents.

```js
exports.getUsers = async (req, res) => {
  const page  = Math.max(parseInt(req.query.page)  || 1, 1);
  const limit = Math.max(parseInt(req.query.limit) || 10, 1);
  const skip  = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find().select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments()
  ]);
  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), users });
};
```

**Points to remember.** Always sort so pages are stable; validate `page`/`limit` and cap `limit` (e.g. 100); very large `skip` values get slow, where range/cursor pagination is better.

**Conclusion.** The subtraction of 1 converts a human page number into a zero-based offset, so each page starts exactly where the previous one ended.

## @Q node-04 | Node.js + Express + MongoDB | descriptive | 20 | Routes, controllers, server workflow
### Question
Analyze how the routes, controllers, and server configuration work together in a Node.js Express application to handle MongoDB CRUD operations. Explain the complete workflow from receiving a request to storing data in the database.
### Answer
**Architecture (MVC-style).**
```
Client → server.js (middleware) → routes → [auth middleware] → controller → model (Mongoose) → MongoDB
                                                                       ↓
Client ← JSON response + status code ←─────────────────────────────────┘
```

**1. Server configuration (`server.js` / `app.js`)**
- Loads env vars (`dotenv`), creates `const app = express()`.
- Registers global middleware: `express.json()` (parses JSON body into `req.body`), `cors()`, logging.
- Connects to MongoDB with `mongoose.connect(process.env.MONGO_URI)`.
- Mounts routers: `app.use('/api/users', userRoutes)`, then an error handler, then `app.listen(PORT)`.

**2. Routes (`routes/userRoutes.js`)** map *HTTP verb + URL* to a controller function and optionally add middleware.
```js
router.post('/', createUser);        router.get('/', getUsers);
router.get('/:id', getUserById);     router.put('/:id', updateUser);   router.delete('/:id', deleteUser);
```

**3. Controllers** contain the logic: read `req.body / req.params / req.query`, validate, call the model, and send `res.status(...).json(...)`.

**4. Model (`models/User.js`)** defines the Mongoose schema (types, `required`, `unique`) and gives methods like `create`, `find`, `findById`, `findByIdAndUpdate`, `findByIdAndDelete`.

**Workflow for `POST /api/users` (Create)**
1. Client sends JSON with `Content-Type: application/json`.
2. `express.json()` parses it into `req.body`.
3. Express matches `/api/users` + POST in the router and calls `createUser`.
4. Controller validates input, then `await User.create(req.body)`.
5. Mongoose validates against the schema, converts to BSON and sends `insertOne` to MongoDB; the DB assigns `_id`.
6. Controller replies `201 Created` with the new document; errors go to `400` (validation), `409` (duplicate) or `500`.

**CRUD mapping**
| Operation | HTTP | Mongoose call | Status |
|---|---|---|---|
| Create | POST | `Model.create()` | 201 |
| Read | GET | `find()`, `findById()` | 200 / 404 |
| Update | PUT/PATCH | `findByIdAndUpdate(id, body, {new:true})` | 200 / 404 |
| Delete | DELETE | `findByIdAndDelete()` | 200 / 404 |

**Why this separation?** Routes stay thin, controllers are testable, configuration is in one place, and the database can change without touching URLs.

**Conclusion.** The server wires middleware and DB, routes dispatch requests, controllers apply business logic, and models persist data in MongoDB, with each layer having one clear job.

## @Q node-05 | Node.js + Express + MongoDB | descriptive | 15 | JWT payload and middleware
### Question
Explain the structure of a JWT payload used in this application and how it is used later by the middleware to identify the requesting user.
### Answer
**Introduction.** A JSON Web Token has three Base64URL parts separated by dots: `header.payload.signature`.
- **Header**: algorithm and type, e.g. `{"alg":"HS256","typ":"JWT"}`.
- **Payload**: the *claims*.
- **Signature**: `HMACSHA256(base64(header) + "." + base64(payload), SECRET)`; it guarantees integrity.

**Payload structure (typical for this app)**
```json
{ "id": "665f1c2e9b1d4a0012ab34cd", "email": "ravi@example.com", "role": "user", "iat": 1718000000, "exp": 1718003600 }
```
- `id` (user `_id`): the identifier used to look up the user later.
- Optional `email` / `role`: for authorization.
- `iat` (issued at) and `exp` (expiry) are registered claims added by the library.
- The payload is only *encoded*, not encrypted, so **never put passwords or secrets in it**.

**Creating it (login)**
```js
const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
res.json({ token });
```

**Using it in the middleware**
```js
const jwt = require('jsonwebtoken'); const User = require('../models/User');
module.exports = async (req, res, next) => {
  const header = req.headers.authorization;               // "Bearer <token>"
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ message: 'No token' });
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET); // checks signature + exp
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch (err) { res.status(401).json({ message: 'Invalid or expired token' }); }
};
```

**Flow.** Client sends `Authorization: Bearer <token>` → middleware extracts and verifies the token (signature, expiry) → reads `decoded.id` → loads the user and attaches it to `req.user` → `next()` lets the controller know *who* is calling (e.g. `GET /api/profile` uses `req.user._id`).

**Failure cases.** Missing header → 401; tampered or wrong secret → `JsonWebTokenError` → 401; expired → `TokenExpiredError` → 401.

**Conclusion.** The payload carries the minimal identity (`id`, role, times); the signature makes it trustworthy; the middleware turns it into `req.user` so the server stays stateless.

## @Q node-06 | Node.js + Express + MongoDB | coding | 20 | fs.readFile, rename, readdir
### Question
Apply fs.readFile(), fs.rename(), and fs.readdir() to solve: file1.txt and file2.txt are in the root directory. Read the content of file1.txt, move both files into a submissions directory, and then display all files in that directory.
### Answer
**Approach.** (1) read `file1.txt` and print it, (2) make sure `submissions/` exists, (3) `rename` each file into it (rename = move), (4) `readdir` the folder and print. Callbacks must be nested (or use promises) because each step depends on the previous one finishing.

**Callback version**
```js
const fs = require('fs');
const path = require('path');

fs.readFile('file1.txt', 'utf8', (err, data) => {
  if (err) return console.error('Read error:', err.message);
  console.log('Content of file1.txt:', data);

  fs.mkdir('submissions', { recursive: true }, (err) => {      // no error if it already exists
    if (err) return console.error('mkdir error:', err.message);

    fs.rename('file1.txt', path.join('submissions', 'file1.txt'), (err) => {
      if (err) return console.error('Move file1 failed:', err.message);

      fs.rename('file2.txt', path.join('submissions', 'file2.txt'), (err) => {
        if (err) return console.error('Move file2 failed:', err.message);

        fs.readdir('submissions', (err, files) => {
          if (err) return console.error('readdir error:', err.message);
          console.log('Files in submissions:', files);   // [ 'file1.txt', 'file2.txt' ]
        });
      });
    });
  });
});
```

**Modern async/await version**
```js
const fs = require('fs').promises;
(async () => {
  try {
    console.log(await fs.readFile('file1.txt', 'utf8'));
    await fs.mkdir('submissions', { recursive: true });
    await fs.rename('file1.txt', 'submissions/file1.txt');
    await fs.rename('file2.txt', 'submissions/file2.txt');
    console.log(await fs.readdir('submissions'));
  } catch (e) { console.error(e.message); }
})();
```

**Method notes**
- `fs.readFile(path, encoding, cb)` returns text; without an encoding you get a `Buffer`.
- `fs.rename(old, new, cb)` moves/renames; the destination folder must already exist, so `mkdir` first. It can fail across different drives (`EXDEV`).
- `fs.readdir(path, cb)` returns an array of names.

**Sample output**
```
Content of file1.txt: Hello from file 1
Files in submissions: [ 'file1.txt', 'file2.txt' ]
```

## @Q node-07 | Node.js + Express + MongoDB | descriptive | 15 | findByIdAndUpdate and {new:true}
### Question
Analyze the purpose and functionality of the `.findByIdAndUpdate()` method in the updateUser controller. Explain why the `{ new: true }` option is critical when updating user documents, and describe what would happen if this option were omitted.
### Answer
**Purpose.** `Model.findByIdAndUpdate(id, update, options)` finds one document by `_id`, applies the update in a single atomic operation and returns the document. It is a shortcut for `findOneAndUpdate({_id: id}, update, options)`.

```js
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,                // which document
      req.body,                     // what to change (use $set / whitelist fields)
      { new: true, runValidators: true }   // options
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.status(200).json(user);
  } catch (err) { res.status(400).json({ message: err.message }); }
};
```

**How it works.** (1) Mongoose casts `id` to ObjectId (invalid ids throw `CastError`). (2) Sends a `findOneAndUpdate` command; the read and write are atomic. (3) Returns a promise resolving to the document, or `null` when no match exists.

**Why `{ new: true }` is critical**
- By default Mongoose returns the document **as it was before the update** (the original). With `new: true` (`returnDocument: 'after'` in newer versions) it returns the **updated** document.
- The API response should show the client the new state (new name, email, etc.) so the UI can refresh immediately without a second GET.

**If omitted.** Example: user name is "Asha"; client sends `{name:"Asha K"}`.
- Without `new:true`: database becomes "Asha K", but the response shows `{name:"Asha"}`, which looks as if the update failed, causing confusion, wrong UI state and duplicate retries.
- With `new:true`: the response shows `{name:"Asha K"}`.
The data in MongoDB is updated in both cases; only the *returned* document differs.

**Related options.** `runValidators: true` (update validators do not run by default), `upsert`, `select`/projection. Remember to hash a changed password separately, because `findByIdAndUpdate` bypasses `save()` middleware.

**Conclusion.** `findByIdAndUpdate` gives an atomic update-and-fetch; `{new:true}` makes the controller return the updated record rather than a stale one.

## @Q node-08 | Node.js + Express + MongoDB | descriptive | 18 | Postman tests for authentication
### Question
Explain the complete set of Postman tests (register, login, protected route, missing/invalid token) used to validate this authentication system.
### Answer
**Setup.** Start the server and MongoDB; in Postman create an environment with `baseUrl = http://localhost:5000` and a variable `token`. Set header `Content-Type: application/json` for body requests.

**Test 1: Register** (`POST {{baseUrl}}/api/auth/register`)
```json
{ "name": "Ravi", "email": "ravi@example.com", "password": "Pass@123" }
```
Expected: **201 Created**, body has user id/email, **no password**. Repeating the same request should give **409/400** (duplicate email), and a missing field gives **400**. Check in MongoDB that the stored password is a bcrypt hash (`$2b$10$...`).

**Test 2: Login** (`POST {{baseUrl}}/api/auth/login`)
```json
{ "email": "ravi@example.com", "password": "Pass@123" }
```
Expected: **200 OK** with `{ "token": "eyJ..." }`. Save it automatically in the Tests tab:
```js
pm.test("login ok", () => pm.response.to.have.status(200));
pm.environment.set("token", pm.response.json().token);
```
Negative: wrong password or unknown email → **401** "Invalid credentials" (same message for both, so attackers cannot learn which emails exist).

**Test 3: Protected route with valid token** (`GET {{baseUrl}}/api/users/profile`)
Header `Authorization: Bearer {{token}}` (or the Auth tab → Bearer Token). Expected: **200 OK** with the user's data.

**Test 4: Missing token.** Same request with no Authorization header. Expected: **401 Unauthorized** `{ "message": "No token provided" }`.

**Test 5: Invalid token.** Use `Bearer abc.def.ghi` or a valid token with one character altered. Expected: **401** "Invalid token" (signature check fails). An *expired* token (create with `expiresIn:'5s'`, wait) → **401** "Token expired".

| # | Test | Request | Expected |
|---|---|---|---|
| 1 | Register | POST /register | 201 |
| 1b | Duplicate / invalid input | POST /register | 409 / 400 |
| 2 | Login | POST /login | 200 + token |
| 2b | Bad credentials | POST /login | 401 |
| 3 | Protected, valid token | GET /profile | 200 |
| 4 | No token | GET /profile | 401 |
| 5 | Invalid / expired token | GET /profile | 401 |

**Automation.** Add `pm.test` scripts and run the collection with the Collection Runner (or Newman) for regression testing.

**Conclusion.** These tests cover the happy path and the failure paths, proving registration, hashing, token issue and token verification all behave correctly.

## @Q node-09 | Node.js + Express + MongoDB | descriptive | 15 | bcrypt.hash vs bcrypt.compare
### Question
Compare bcrypt.hash() and bcrypt.compare(), explaining when each is used in the registration and login flow respectively.
### Answer
**Why bcrypt.** Passwords must never be stored in plain text. bcrypt is a slow, salted, adaptive hashing algorithm designed to resist brute force and rainbow-table attacks.

**bcrypt.hash(plain, saltRounds)**
- Used at **registration** (and password change).
- Generates a random salt, runs the Blowfish-based algorithm 2^saltRounds times and returns a string such as `$2b$10$<22-char salt><31-char hash>`.
- The same password gives a different hash each time because of the random salt.
- Hashing is one-way; the original password cannot be recovered.

**bcrypt.compare(plain, hash)**
- Used at **login**.
- Reads the salt and cost factor embedded inside the stored hash, hashes the entered password with them and compares the results (constant-time). Returns a boolean (promise).
- You must not hash again and compare strings yourself, because a new hash would use a new salt and never match.

```js
// registration
const hashed = await bcrypt.hash(req.body.password, 10);
await User.create({ email, password: hashed });

// login
const user = await User.findOne({ email });
if (!user || !(await bcrypt.compare(req.body.password, user.password)))
  return res.status(401).json({ message: 'Invalid credentials' });
const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
```

| | bcrypt.hash() | bcrypt.compare() |
|---|---|---|
| When | Register / change password | Login |
| Input | plain password + salt rounds | plain password + stored hash |
| Output | hash string | true / false |
| Stored in DB? | Yes, result stored | Nothing stored |
| Salt | Newly generated | Extracted from stored hash |

**Best practices.** Use cost 10–12; always `await` (async versions do not block the event loop); give the same error for unknown email and wrong password; never log passwords.

**Conclusion.** `hash` creates the protected value during registration, `compare` verifies a login attempt against it without ever decrypting anything.

## @Q node-10 | Node.js + Express + MongoDB | descriptive | 15 | findById and 404 handling
### Question
Analyze how the .findById() method works in the getUserById controller function and explain why error handling with a 404 status code is essential when a user is not found in the MongoDB collection.
### Answer
**How `findById` works.** `Model.findById(id)` is shorthand for `findOne({ _id: id })`. Mongoose casts the string to an `ObjectId`, queries the collection (using the automatic `_id` index, so it is fast), and resolves to **one document**, or **`null`** when nothing matches. It does *not* throw for "not found".

```js
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(200).json(user);
  } catch (err) {
    if (err.name === 'CastError')          // malformed id such as /users/123
      return res.status(400).json({ message: 'Invalid user id' });
    res.status(500).json({ message: 'Server error' });
  }
};
```

**Why the 404 check is essential**
1. *Correct semantics*: 404 Not Found tells the client the resource does not exist; 200 with `null` would wrongly signal success.
2. *Prevents crashes*: using `user.name` on `null` throws `TypeError: Cannot read properties of null`, which would produce an unhelpful 500 or crash the process.
3. *Client logic*: front ends branch on status codes (show "user not found" page, stop retries).
4. *Security/consistency*: uniform, predictable error responses avoid leaking stack traces or internal details.
5. *Debugging and monitoring*: 404, 400 and 500 can be told apart in logs.

**Status codes in this controller**
| Situation | Code |
|---|---|
| Found | 200 |
| Valid id, no document | 404 |
| Malformed ObjectId (CastError) | 400 |
| DB/server failure | 500 |

**Conclusion.** `findById` returns `null` rather than an error for a missing record, so the controller must test for it and return 404 to give the client an accurate, safe and useful response.
