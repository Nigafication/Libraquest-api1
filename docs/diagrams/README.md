# LibraQuest Diagrams

This directory contains six diagrams documenting the implemented LibraQuest API, its gameplay workflow, application architecture, Sequelize models, and database relationships.

Each diagram is available in two formats:
- **PNG:** High-resolution image for viewing and embedding in documents.
- **SVG:** Scalable vector image for clear viewing at different sizes.

## Diagram Index

| Diagram | Files | Description |
|---|---|---|
| Use Case | `use-case.png`, `use-case.svg` | Shows the capabilities available to players, hosts, administrators, and the Library Game Hub, including authentication, session management, question bank management, gameplay, and results. |
| Class | `class.png`, `class.svg` | Shows the six core Sequelize models, their principal attributes, primary and foreign keys, and one-to-many associations. |
| Sequence | `sequence.png`, `sequence.svg` | Shows the gameplay interaction between the player client, Express API, authentication middleware, gameplay service, repositories, and PostgreSQL when retrieving a question and submitting an answer. |
| Activity | `activity.png`, `activity.svg` | Shows the server-side gameplay flow, including authentication, question timing, answer validation, star awarding, timeout handling, and player completion. |
| ERD | `erd.png`, `erd.svg` | Shows the six main database tables, their foreign-key relationships, unique constraints, and important data constraints. |
| Architecture | `architecture.png`, `architecture.svg` | Shows the API clients, Express application, authentication and authorization, API modules, service layer, data access layer, PostgreSQL database, and supporting components. |

## Implementation References

The diagrams describe the implemented project and should be read alongside these source files:

- `src/models/` - Sequelize models and associations.
- `db/migrations/` - Database schema changes and constraints.
- `src/routes/` - API route definitions.
- `src/controllers/` - Request handling.
- `src/services/` - Application and gameplay logic.
- `src/repositories/` - Data access operations.
- `src/docs/openapi.yaml` - OpenAPI specification.

## Maintenance

Update the relevant diagrams whenever changes to the database schema, model associations, API capabilities, gameplay workflow, or application architecture make the current documentation inaccurate.

The architecture diagram documents the production deployment configuration in `render.yaml`. It does not by itself establish that the live deployment has been verified.
