# OOP Lab 4 — Generics in Practice

## Part 1 — The Problem

**Prediction 1** — No line is underlined in red: `items: any[]` and `find(id): any` switch the type checker off, so `awa.getName()` and even `awa.describe()` look legal. Running the file prints `Awa` and then **crashes** with `TypeError: awa.describe is not a function`, because at runtime `awa` is a `Member`, and `Member` has no `describe()`.

**Question 1** — It gave up **type checking**: the compiler no longer knows what is inside the list, so every member of the list is accepted and every member access is unchecked. `memberList.add(42)` would **not** be caught — no red underline; it compiles and blows up at runtime (`item.getId is not a function`), i.e. the error moves from the editor to the user.

## Part 2 — A Generic Catalog

### 2.1 Type Parameter and Constraint

**Question 2** — Both lines are underlined with the same message:

```text
Property 'getId' does not exist on type 'T'.
```

TypeScript refuses because `T` is **unconstrained**: it stands for *any* type, including `number` or `Date`, and the compiler may only use members that every possible `T` is guaranteed to have. Since nothing in `class Catalog<T>` promises a `getId()`, the call is not safe.

### 2.2 Experiments

**Question 3** — Because TypeScript is **structural**, not nominal: an object is compatible with `HasId` if it simply *has* a public `getId(): string`, whether or not it says `implements HasId`. `Book` and `Member` both satisfy the shape, so both are accepted. `implements` would only document the intent; it is not required for compatibility.

**Question 4**

- **(a)** `Argument of type 'Member' is not assignable to parameter of type 'Book'. … Property 'describe' is missing in type 'Member' but required in type 'Book'.` The mistake prevented: sliding a member into the book catalog and finding it later as a `Book` and calling `describe()`. Made possible by **fixing `T` once, at construction** (`new Catalog<Book>()`).
- **(b)** `Type 'number' does not satisfy the constraint 'HasId'.` The mistake prevented: a catalog of things that have no ID, where `add()` could never de-duplicate. Made possible by the **constraint `T extends HasId`**.
- **(c)** `'found' is possibly 'undefined'.` The mistake prevented: calling a method on the result of a `find()` that may have found nothing (the same crash as Prediction 1). Made possible by the **return type `T | undefined`** — the compiler forces you to narrow before use.

### 2.3 Change the Inside, Not the Outside

**Prediction 2** — No test line needs to change; the output is still Checkpoint 1, character for character.

**Question 5** — Because of **encapsulation**: `items` is `private`, so the array/`Map` switch is invisible from outside. The public surface (`add`, `find`, `count`, and the types they take and return) did not change, so no caller can tell the difference.

**Question 6** — With the array version and `all()` returning `this.items`, one line of caller code breaks the rule:

```typescript
books.all().push(new Book("B-001", "Another Copy"));
```

Two entries now share `B-001`, because the caller pushed into the catalog's own storage and bypassed `add()`. Returning `Array.from(this.items.values())` hands out a **new** array: mutating it (push, pop, sort) changes the copy, not the catalog's storage, so every change still has to go through `add()`.

## Part 3 — Generic or Not?

**Question 7** — Copying `mostCostlyPlain(...)`'s result and calling `plain.describe()` underlines with:

```text
Property 'describe' does not exist on type 'Borrowable'.
```

TypeScript cannot see it because the **static type** of the result is the declared return type, `Borrowable | undefined`, and `Borrowable` only promises `lateFee()`. The fact that the object happens to be a `Dvd` is runtime information the type system has thrown away at the return statement.

**Prediction 3** — `worstOverall` has type `Book | Laptop | undefined`, inferred from the element types of `[novel, laptop]`. `worstOverall.describe()` is **not** accepted: `Property 'describe' does not exist on type 'Book | Laptop'. Property 'describe' does not exist on type 'Laptop'.` `lateFee(3)` is accepted, because both types have it, and prints `8000`.

**Question 8** — The rule: *a generic is worth it when the function's result type depends on the argument's type* — that is, when it **returns one of its inputs** (or a container/derivative of them), so the caller needs that specific type back. `totalFees` returns a plain `number` whatever it is given, so a type parameter would add nothing; `mostCostly` returns one of the items, so its type must follow the elements' type.

The type seen in Prediction 3 is a **union**: with `[novel, laptop]`, TypeScript infers `T = Book | Laptop`, so the result is `Book | Laptop | undefined`. The union is exactly why only the members **common to both** are callable — `lateFee()` yes, `describe()` no.

## Part 4 — A Generic Class as a Part

**Question 9** — `T` is chosen **inside `Book`, at the point of use**: the field is declared `reservations: Queue<string>`, so `T = string` (a queue of member names). `Book` itself needs no type parameter because it already knows what it stores.

With `class Book extends Queue<string>`, `enqueue`, `dequeue` and `size` become **public members of `Book`**, so anyone can bypass the rules with one line, for example:

```typescript
book.enqueue("Moussa");   // jumps the queue: never went through borrow()
```

`book.dequeue()` is just as bad — it silently removes the first person waiting. Composition keeps `Queue` private and forces every change through `borrow()` / `giveBack()`.

**Question 10** — First call: Awa already had the book, so Moussa **joined the queue** (`false` = "you did not get the book", not "nothing happened"). Second call: Moussa was **already waiting**, so nothing changed (`false`).

The caller cannot tell the two apart, nor tell them from "you already have the book" or "the book was taken and you are now first in line": `boolean` collapses *four different outcomes* into one bit of information.

**Task 3 — class diagram**

```mermaid
classDiagram
    class Queue~T~ {
        -items: T[]
        +enqueue(item: T) void
        +dequeue() T
        +size() number
        +includes(item: T) boolean
    }
    class Book {
        -title: string
        -borrower: string
        -reservations: Queue~string~
        +borrow(member: string) boolean
        +giveBack() boolean
        +getBorrower() string
        +waiting() number
    }
    Book "1" *-- "1" Queue~T~ : reservations
```

**Question 11** — **Composition**, with the filled diamond at the `Book` end. The book creates its own queue (`= new Queue<string>()`), nothing outside can reach that queue because the field is private, and the queue is meaningless without its book — it is created with it and dies with it. An association or an aggregation would both suggest the queue can be shared with, or outlive, the book.

## Part 5 — What Generics Cannot Do

**Prediction 4** — The red underline is on `T` in `value instanceof T`:

```text
'T' only refers to a type, but is being used as a value here.
```

Run anyway: it does **not** print `true` or `false`, it **stops** with `ReferenceError: T is not defined`. `node` strips the type annotations, so at runtime `T` is simply an identifier that nothing declares.

**Prediction 5** — No red underline, because `JSON.parse` returns `any` and `any` is assignable to any `T`. The two lines print:

```text
Things Fall Apart
NaN
```

The second line is `NaN` because the JSON has no `copies`: `books[0].copies` is `undefined`, and `undefined + 1` is `NaN`.

**Question 12** — One fact explains both: **types are erased at runtime**. `node` deletes every annotation, type parameter and interface, so `T` leaves no trace in the running program — it cannot be used as a value (`instanceof T`), and it cannot check anything (`parseJson<T>` performs no verification; it just calls `JSON.parse` and trusts the claim). The type is a promise the compiler makes, not a mechanism the runtime enforces.

Therefore data coming **from outside** the program (HTTP response, file, JSON, form input) must be checked **at the boundary where it enters** — with hand-written validation or a type guard that inspects the actual values — *before* it is typed as `BookData[]`. After that check, the type is safe to use inside the program.

## Part 6 — Design a Generic Class

**Question 13** — `best()` returns `T`, so the caller keeps the **full, concrete type** of the item: after `if (top) console.log(top.describe())`, `top` is a `Book` and every `Book` member is available. If `best()` returned `HasId`, the caller would only be allowed to call `getId()` — nothing specific to `Book` (or to `Member`, for `Ratings<Member>`) would be visible, and they would have to cast the result back to get the rest, defeating the point of the generic.