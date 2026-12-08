# Security Specification & Payload-First TDD (`chatbot`)

## 1. Data Invariants
1. **User Profile Ownership**: A `/users/{userId}` document may only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
2. **No Cross-User Listing**: Listing `/users` is strictly denied (`allow list: if false;`) to prevent PII (`email`, `name`) enumeration.
3. **Message Subcollection Master Gate**: A `/users/{userId}/messages/{messageId}` document cannot be created unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
4. **Immutable Ownership & Creation Timestamps**: `uid` and `createdAt` are immutable across updates; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Payload Sizes**: All string fields (`name <= 80`, `email <= 254`, `text <= 8000`, `timeLabel <= 40`) and document IDs (`<= 128` matching `^[a-zA-Z0-9_\-]+$`) are strictly constrained.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Profile Read**: Unauthenticated client attempts `get(/users/userA)`.
2. **Cross-User Profile Read (PII Leak)**: Verified `userB` attempts `get(/users/userA)`.
3. **Blanket User List Enumeration**: Verified `userA` attempts `list(/users)`.
4. **Unverified Email Spoofing**: Authenticated `userA` with `email_verified: false` attempts `create(/users/userA)`.
5. **UID Spoofing on Create**: Verified `userA` attempts `create(/users/userA)` with `{ uid: "userB" }`.
6. **Shadow Field Injection on Profile Create**: Verified `userA` attempts `create(/users/userA)` with extra field `{ isAdmin: true }`.
7. **Shadow Update on Profile**: Verified `userA` attempts `update(/users/userA)` modifying `uid` or `createdAt`.
8. **Fake Client Timestamp**: Verified `userA` attempts `create(/users/userA)` with client-forged `createdAt` instead of `request.time`.
9. **Oversized Name / ID Poisoning**: Verified `userA` attempts `create(/users/userA)` with `name` of 500 characters or `create(/users/invalid..id)`.
10. **Orphaned Message Write (No Parent)**: Verified `userA` attempts `create(/users/userA/messages/m1)` before `/users/userA` exists.
11. **Cross-User Message List**: Verified `userB` attempts `list(/users/userA/messages)`.
12. **Invalid Sender / Oversized Message**: Verified `userA` attempts `create(/users/userA/messages/m1)` with `sender: "admin"` or `text` > 8000 chars.
