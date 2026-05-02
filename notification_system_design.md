# Notification System Design

---

# Stage 1 — REST API Design

## Objective

Design a backend system to fetch and manage notifications for logged-in students.

---

## Endpoints

### 1. Get all notifications

```
GET /notifications
```

**Headers**

```
Authorization: Bearer <token>
```

**Response**

```json
[
  {
    "id": "uuid",
    "type": "Placement",
    "message": "Company hiring",
    "isRead": false,
    "createdAt": "timestamp"
  }
]
```

---

### 2. Get unread notifications

```
GET /notifications/unread
```

---

### 3. Mark notification as read

```
PATCH /notifications/{id}/read
```

---

### 4. Mark all as read

```
PATCH /notifications/read-all
```

---

### 5. Real-time notifications

**Approach:**

* Use **WebSockets** for bidirectional communication
* Alternative: **Server-Sent Events (SSE)** for lightweight streaming

---

## Authentication

* JWT-based authentication
* Token passed via `Authorization` header

---

---

# Stage 2 — Storage Design

## Database Choice: PostgreSQL

### Why PostgreSQL?

* Strong consistency
* Efficient querying with indexes
* Structured data fits notification use case

---

## Schema Design

### Table: students

| Column | Type |
| ------ | ---- |
| id     | UUID |
| name   | TEXT |
| email  | TEXT |

---

### Table: notifications

| Column     | Type      |
| ---------- | --------- |
| id         | UUID      |
| student_id | UUID      |
| type       | TEXT      |
| message    | TEXT      |
| is_read    | BOOLEAN   |
| created_at | TIMESTAMP |

---

## Indexing

* `(student_id, is_read, created_at DESC)`
* `(student_id, type)`

---

## Scaling Strategy

* Partition by `created_at`
* Archive old notifications
* Use caching for unread counts

---

---

# tage 3 — Query Optimization

## 🔹 Given Query

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

---

## Issues

* Full table scan without index
* Sorting large dataset
* `SELECT *` is inefficient

---

## Optimized Solution

### Add Composite Index

```sql
CREATE INDEX idx_notifications
ON notifications(studentID, isRead, createdAt DESC);
```

---

### Improve Query

```sql
SELECT id, message, type, createdAt
FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC
LIMIT 50;
```

---

## Why not index all columns?

* Increased storage
* Slower writes
* Not all indexes are useful

---

## Additional Query

**Students with placement notifications in last 7 days**

```sql
SELECT DISTINCT studentID
FROM notifications
WHERE type = 'Placement'
AND createdAt >= NOW() - INTERVAL '7 days';
```

---

---

# Stage 4 — Performance Optimization

## Problem

Notifications fetched on every page load → DB overload

---

## Solutions

### 1. Caching

* Cache recent notifications
* Cache unread count

### 2. Pagination

* Load only first N notifications

### 3. Lazy Loading

* Load older notifications on scroll

### 4. WebSockets / SSE

* Push new notifications instead of polling

---

## Trade-offs

| Approach   | Pros      | Cons                    |
| ---------- | --------- | ----------------------- |
| Cache      | Fast      | Invalidation complexity |
| WebSocket  | Real-time | Harder to scale         |
| Pagination | Efficient | Requires UI handling    |

---

---

# Stage 5 — System Design Fix

## Given Code Problem

```python
for student in students:
    send_email()
    save_db()
```

---

## Issues

* Sequential processing
* No retry mechanism
* Tight coupling
* Failure affects entire loop

---

## Improved Design

### Use Queue-Based Architecture

1. Create notification job
2. Push to queue
3. Worker processes job

---

## Improved Flow

```text
API → Queue → Worker → DB + Email + Push
```

---

##  Benefits

* Scalable
* Fault-tolerant
* Retry support
* Decoupled components

---

---

# Stage 6 — Priority Inbox

## Objective

Return **top 10 unread notifications** sorted by priority.

---

## Priority Rules

| Type      | Priority |
| --------- | -------- |
| Placement | 3        |
| Result    | 2        |
| Event     | 1        |

---

## Sorting Logic

1. Sort by type priority
2. Then sort by timestamp (latest first)

---

## Algorithm

```js
const priority = {
  Placement: 3,
  Result: 2,
  Event: 1
};

notifications.sort((a, b) => {
  if (priority[b.Type] !== priority[a.Type]) {
    return priority[b.Type] - priority[a.Type];
  }
  return new Date(b.Timestamp) - new Date(a.Timestamp);
});
```

---

## Output

* Top 10 notifications
* Highest priority + most recent first

---

# Screenshots

## Screenshot 1 

![Screenshot 1](./screenshots/1.png)

## Screenshot 2 

![Screenshot 2](./screenshots/2.png)

## Screenshot 3 

![Screenshot 3](./screenshots/3.png)

---

