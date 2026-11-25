# Agent Instructions for GAWI App

Welcome to GAWI App (Gerakan Administrasi Wujudkan Integrasi) codebase.

## Mandatory Instruction for Any Coding or Refactoring Task

Before writing, refactoring, or reviewing any code in this repository:
1. **Always read and adhere to:** [docs/standards/CODING_STANDARDS.md](file:///c:/Users/mreko/Workspaces/BPS/main-apps/gawi-app/docs/standards/CODING_STANDARDS.md).
2. **Frontend Caching Standards (TanStack Query):**
   - Large or frequently fetched datasets (master data, paginated tables, calendar schedules, archives) **must be cached first using TanStack Query (`useQuery`)** to prevent redundant API calls and avoid performance bottlenecks.
   - Always configure appropriate `staleTime`, `gcTime`, and invalidate cache queries (`queryClient.invalidateQueries`) after create/update/delete mutations.
3. **Backend Query Optimization Standards (Laravel):**
   - All database queries **must be optimized for speed and efficiency**:
     - Prevent N+1 query bottlenecks via targeted *Eager Loading* (`with(['relation:id,foreign_key,name'])`).
     - Use selective column projection (`select(['id', 'column', ...])`); avoid `select *` on large tables.
     - Use `chunkById()` or `cursor()` (LazyCollection) for large exports/imports to keep PHP memory usage minimal.
     - Leverage database-level aggregation (`count()`, `exists()`, `sum()`) instead of counting loaded collection models.
     - Implement `Cache::remember()` for static reference data.
4. **Database Transactions:**
   - Any business operation mutating more than 1 database table must be enclosed in `DB::transaction()`.
5. **Security & Form Requests:**
   - Always use `$request->validated()` from Form Requests; never `Model::create($request->all())`.
   - Validate file uploads strictly (MIME types, size limits, UUID filenames).
   - Protect routes and actions using centralized RBAC role groups: **never hardcode role arrays inline**; always define/import from `frontend/src/constants/roles.js` (with `RoleRoute` / `checkRole`) and `backend/config/roles.php` + `App\Support\RoleGroups::hasGroup()`.
6. **Naming & Uniform API Responses:**
   - Follow PascalCase for classes/components, camelCase for methods/hooks, UPPER_SNAKE_CASE for constants.
   - API JSON structure must be uniform: `{ status: 'success'|'error', message, data, errors }`.
7. **Language Standards for Comments & Error Messages:**
   - Use **Indonesian language** for all code comments, DocBlocks, JSDoc, and user-facing error/validation messages.
   - Technical English terms may be kept if translation would be ambiguous or unnatural (e.g. *payload, debounce, middleware, hook, rollback, guard clause*).
8. **Strict File Length Limit:**
   - Keep custom application files between **100 and 300 lines**.
   - Modularize large React components into custom hooks and subcomponents.
   - Modularize large Laravel controllers into dedicated Service classes and Form Requests.
9. **Refactoring Standards (Refactoring Guru):**
   - Apply *Composing Methods*, *Moving Features between Objects*, *Organizing Data*, *Simplifying Conditional Expressions (Guard Clauses / Early Return)*, *Simplifying Method Calls*, and *Dealing with Generalization*.
10. **UI/UX Standards:**
    - Every modal must have slide-up transition from bottom to center (`animate-modal-slide-up`).
    - Every button must include an icon (`leftIcon` or `rightIcon`).
    - Page layout must follow unified architecture: `PageHeader` + `Breadcrumb` + CTA action buttons.
    - Forms must use standardized components (`Input`, `Select`, `SearchableSelect`, `AsyncSearchableSelect`, `FileUpload`) with clear red asterisks for required fields and Indonesian validation messages.
    - Data tables must use `TableToolbar` (debounced search + filters), consistent status badges, and `Pagination`.
11. **Ready-to-use Templates & Guides:**
    - Frontend layout, forms, tables, and buttons: `docs/templates/frontend/`
    - Backend controllers, services, and requests: `docs/templates/backend/`
    - Product Requirements: [docs/prd.md](file:///c:/Users/mreko/Workspaces/BPS/main-apps/gawi-app/docs/prd.md).
