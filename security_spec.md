# Security Specification — Veloce CRM

## 1. Data Invariants
1. Every business document (`settings`, `sellers`, `vehicles`, `whatsappChannels`, `leads`, `appointments`) carries an immutable `ownerId` matching the authenticated creator UID (`request.auth.uid`).
2. User emails (PII) are isolated under `/users/{uid}/private/info` and readable only by the owning user or verified admin.
3. Lead messages (`/leads/{leadId}/messages/{messageId}`) require the parent lead document to exist and belong to the caller (`ownerId == request.auth.uid`) or verified admin.
4. All creation and modification timestamps must match `request.time` (`serverTimestamp()`).
5. All email-based admin checks require `request.auth.token.email_verified == true`.
6. Every `allow list` rule enforces `resource.data.ownerId == request.auth.uid || isAdmin()` so no client can scrape other workspaces.
7. Users cannot self-assign `role: "admin"` on `/users/{uid}` creation or update.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/leads` -> DENIED.
2. Authenticated non-owner reads another user's `/leads/{id}` -> DENIED.
3. User sets `ownerId` to another UID when creating a lead -> DENIED.
4. User updates `ownerId` or `createdAt` on an existing lead -> DENIED.
5. User sends unverified email claiming `rafaelmendoncaal@gmail.com` -> DENIED (`email_verified == true` required).
6. User injects shadow field `isVerified: true` during lead creation or update -> DENIED (`hasOnly` / `affectedKeys().hasOnly`).
7. User self-assigns `role: "admin"` in `/users/{uid}` -> DENIED.
8. User creates a lead with 10KB name string -> DENIED (`.size() <= 120`).
9. User creates a lead with invalid stage `"hacked"` -> DENIED (enum check).
10. User sends client-spoofed `createdAt` timestamp instead of `request.time` -> DENIED.
11. User creates message under non-existent or foreign `leadId` -> DENIED (Master Gate `get()`).
12. User queries `/users/{otherUid}/private/info` -> DENIED.
