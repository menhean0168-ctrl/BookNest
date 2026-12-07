# BookNest ERD

Renders as a diagram on GitHub (Mermaid). PK = primary key, FK = foreign key, UK = unique.

```mermaid
erDiagram
    USER {
        int id PK
        string name
        string email UK
        string passwordHash
        enum role "reader | admin"
        datetime createdAt
    }
    CATEGORY {
        int id PK
        string name UK
    }
    BOOK {
        int id PK
        string title
        string author
        string description
        int year "optional"
        string coverUrl
        enum status "pending | approved | rejected"
        datetime createdAt
        int categoryId FK
        int suggestedById FK "optional"
    }
    REVIEW {
        int id PK
        int rating "1-5"
        string text
        datetime createdAt
        int bookId FK
        int userId FK
    }
    READING_LIST_ITEM {
        int id PK
        string status "want to read | read"
        int userId FK
        int bookId FK
    }

    CATEGORY ||--o{ BOOK : "has many (1-N)"
    USER |o--o{ BOOK : "suggests (1-N)"
    USER ||--o{ REVIEW : "writes (1-N)"
    BOOK ||--o{ REVIEW : "receives (1-N)"
    USER ||--o{ READING_LIST_ITEM : "keeps (1-N)"
    BOOK ||--o{ READING_LIST_ITEM : "is listed in (1-N)"
```

## Reading the diagram

- **1-N:** Category to Book, User to Book (suggested by), User to Review, Book to Review.
- **N-N:** User and Book are many-to-many in two ways, both through a table in the middle:
  - `READING_LIST_ITEM` (a user's list, with a `status`)
  - `REVIEW` (a user's rating of a book, with `rating` and `text`)
- `(userId, bookId)` is unique in both middle tables, so a user has at most one review and one list entry per book.
