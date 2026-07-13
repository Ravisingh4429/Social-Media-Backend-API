# Message-Karo 🚀
### Real-Time Social Media & Chat Backend API

`Message-Karo` is a production-ready, feature-rich backend API designed for a modern social media platform. It handles user authentication, private profiles, follow/unfollow workflows, post creation with multi-media uploads, comments with replies, likes, and a real-time messaging system powered by WebSockets.

---

## 🛠️ Tech Stack & Library Details

*   **Runtime Environment**: Node.js
*   **Web Framework**: Express.js (v5)
*   **Database**: MongoDB (using Mongoose ODM)
*   **Real-time Communication**: Socket.io (WebSockets)
*   **Authentication & Security**: JSON Web Tokens (JWT) & bcrypt hashing
*   **File Uploads**: Multer (disk storage storage for post media)
*   **Email Services**: Nodemailer (SMTP configuration for password recovery)

---

## ⚡ Key Features

1. **User Authentication & Profiles**: Secure registration, login, JWT-based protected routes, and SMTP-driven password reset emails.
2. **Social Graph (Follow System)**: Support for public and private accounts. Private accounts receive follow requests which can be accepted or rejected.
3. **Posts Management**: Multi-file media uploads (images and videos up to 15MB each), post deletion (which automatically unlinks local files), likes, comments, and nested comment replies.
4. **Real-time Messaging**: Socket.io-based chat rooms, typing indicators, and database-persisted messaging pipelines.
5. **Feed & Pagination**: Cursor and page-based pagination for user feeds, post comments, and chat messages.

---

## 📁 Project Structure

```text
message-karo/
├── config/
│   ├── multer-upload.js    # Multer configuration for media upload limits & filters
│   └── smtp.js             # Nodemailer transporter and SMTP helper functions
├── middleware/
│   └── auth.js             # JWT verification middleware
├── models/
│   ├── chats.js            # Chat schema
│   ├── messages.js         # Message schema
│   ├── post.js             # Post schema (with comments, replies & likes)
│   └── user.js             # User schema (handles follows, requests & status)
├── router/
│   ├── chats.js            # Chat and REST message routes
│   ├── post.js             # Post, comment, and like routes
│   └── user.js             # User auth, password reset, and follow routes
├── uploads/
│   └── posts/              # Directory where uploaded post media is stored
├── .env                    # Environment variables (DB URI, Secrets, SMTP)
├── index.js                # Application entry point & Socket.io handlers
├── package.json            # NPM dependencies and scripts
└── README.md               # Project documentation
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v16+ recommended) and a running instance of [MongoDB](https://www.mongodb.com/) (local or MongoDB Atlas).

### 2. Clone and Install Dependencies
```bash
# Install package dependencies
npm install
```

### 3. Environment Variables Setup
Create a `.env` file in the root directory and define the following variables:

```ini
# Server Port
PORT=3000

# MongoDB URI Connection String
MONGOOSE_CONNECT=mongodb+srv://<username>:<password>@cluster.mongodb.net/message-karo

# Hashing Rounds
HASH_PASSWORD_KEY=10

# Secret Key for JWT Signing
JWT_TOKEN=your_jwt_secret_key

# SMTP Configurations (e.g. Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_pass=your_app_password
```

### 4. Running the Server

*   **Start the Server**:
    ```bash
    node index.js
    ```
    The console will print `DB connected` once the MongoDB connection is established, and `server is running in <PORT>` when the server starts.

---

## 📡 API Endpoints

All protected endpoints require a `Bearer <token>` header in the format: `Authorization: Bearer your_jwt_token`.

### 1. Authentication & Users (`/api/user`)

| Method | Endpoint | Auth | Description | Payload / Params |
| :--- | :--- | :---: | :--- | :--- |
| **POST** | `/api/user/` | ❌ | Register new user | `{ "username", "email", "password" }` |
| **POST** | `/api/user/login` | ❌ | Login user & retrieve token | `{ "username", "password" }` |
| **GET** | `/api/user/` | Yes | Get current user's profile | |
| **POST** | `/api/user/request-password-reset` | ❌ | Trigger reset email | `{ "email" }` |
| **POST** | `/api/user/reset-password` | ❌ | Complete password reset | `{ "reset_token", "new_password" }` |
| **POST** | `/api/user/:userid/follow` | Yes | Follow or request to follow user | `userid` (URL Parameter) |
| **POST** | `/api/user/accept-request/:requesterid` | Yes | Accept follow request | `requesterid` (URL Parameter) |
| **POST** | `/api/user/reject-request/:requesterid` | Yes | Reject follow request | `requesterid` (URL Parameter) |
| **POST** | `/api/user/:userid/unfollow` | Yes | Unfollow a user | `userid` (URL Parameter) |
| **GET** | `/api/user/:userid/followers` | Yes | Get user's followers list | `userid` (URL Parameter) |
| **GET** | `/api/user/:userid/following` | Yes | Get user's following list | `userid` (URL Parameter) |

---

### 2. Posts, Likes & Comments (`/api/post`)

| Method | Endpoint | Auth | Description | Payload / Params |
| :--- | :--- | :---: | :--- | :--- |
| **POST** | `/api/post/` | Yes | Create post with media (max 10 files) | Multipart form: `media`, `caption`, `tags`, `locations` |
| **GET** | `/api/post/myposts` | Yes | Get current user's posts | Query: `?page=1&limits=10` |
| **GET** | `/api/post/following` | Yes | Get posts feed from following list | Query: `?page=1&limits=10&cursor=timestamp` |
| **DELETE**| `/api/post/:postid` | Yes | Delete a post & its media files | `postid` (URL Parameter) |
| **PATCH** | `/api/post/:postid/like` | Yes | Like/unlike a post | `postid` (URL Parameter) |
| **POST** | `/api/post/:postid/comments` | Yes | Add comment to a post | `postid` (URL Parameter), `{ "text" }` |
| **POST** | `/api/post/:postid/:commentid/replie-comment` | Yes | Reply to a specific comment | `postid`, `commentid` (URL Params), `{ "text" }` |
| **DELETE**| `/api/post/:postid/comment/:commentid` | Yes | Delete comment (by author/post owner)| `postid`, `commentid` (URL Params) |

---

### 3. Chats & REST Messages (`/api/chats`)

| Method | Endpoint | Auth | Description | Payload / Params |
| :--- | :--- | :---: | :--- | :--- |
| **GET** | `/api/chats/` | Yes | Get list of user's active chats | |
| **POST** | `/api/chats/createchat` | Yes | Open/create a chat with user | `{ "reciverid" }` |
| **GET** | `/api/chats/:chatId/message` | Yes | Get messages in a chat | `chatId` (URL Param), Query: `?page=1&limit=10` |
| **POST** | `/api/chats/message` | Yes | Send REST-based message | `{ "chatId", "content" }` |

---

## 🔌 Socket.io WebSockets

The WebSocket connection handles real-time message delivery and typing indicators.

### Client-to-Server Listeners

1. **`joinRoom`**
   * **Payload**: `chatId` (string)
   * **Description**: Subscribes the socket to a private room identified by `chatId`.

2. **`typing`**
   * **Payload**: `{ chatId, username }`
   * **Description**: Informs other participants in the room that the user is currently typing.

3. **`stopTyping`**
   * **Payload**: `{ chatId }`
   * **Description**: Informs other participants that the user stopped typing.

4. **`sendMessage`**
   * **Payload**: `{ content, chatId, userId }`
   * **Description**: Saves the message to the database, updates the parent chat model's `lastMessage` property, and broadcasts the populated message to the room.

### Server-to-Client Emitters

1. **`showTyping`**
   * **Payload**: `"username is typing..."`
   * **Description**: Broadcasted to room members when a participant emits `typing`.

2. **`hideTyping`**
   * **Payload**: No payload
   * **Description**: Broadcasted to room members when a participant emits `stopTyping`.

3. **`getMessage`**
   * **Payload**: Populated Message Object (contains sender details, message content, and timestamps)
   * **Description**: Dispatched to all users in the specific `chatId` room on a new message event.

4. **`errorInSendMessage`**
   * **Payload**: Error string (e.g., `"Content is required"`, `"Access denied!"`)
   * **Description**: Dispatched directly to sender socket in case of validation/auth errors during `sendMessage`.
