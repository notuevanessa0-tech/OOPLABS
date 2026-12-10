# OOP Lab 2 — Encapsulation in Practice

## Part 0 — Starting Point

`course.ts` copied from Lab 1; `node course.ts` still shows enrolment, the duplicate rule, `closeRegistration` and `withdraw` working.

## Part 1 — Three Bypass Attempts

**Prediction 1**

| Attempt | Will it run? | Will it succeed? |
|---|---|---|
| `oop.capacity = -100;` | Yes | Yes — the field is public, so the assignment is legal and the course can never fill again |
| `oop.enrolledStudents.push("Intruder");` | Yes | Yes — the array is public; the push skips `enroll()` entirely, so no capacity, duplicate or closed-registration check runs |
| `oop.registrationOpen = true;` | Yes | Yes — the field is public; a closed course silently re-opens |

Ran it: all three succeed, and the print statements show a capacity of `-100`, `Intruder` in the list, and a course that accepts students after `closeRegistration()`. The three rules exist, but nothing forces outside code to go through them.

## Part 2 — Closing the Door

**Question 1** — Hovering over `oop.capacity = -100;` gives:

```text
Property 'capacity' is private and only accessible within class 'Course'.
```

(ts(2341)) — the `2341` is TypeScript's diagnostic code for "property is private", and the message names both the member and the class that owns it.

## Part 3 — Running Versus Checking

**Prediction 2** — The program **executes normally**, and all three attempts **succeed**: the capacity becomes `-100`, `Intruder` is added, and the closed course re-opens. The red underlines change nothing at runtime.

**Question 2** — Two facts explain it:

1. **`node` does not type-check.** It only *strips* the type annotations and runs the remaining JavaScript. The word `private` is an annotation: it disappears completely before a single line executes. The checker that reads it lives in the editor (the TypeScript language service), and it never gets a vote at runtime.
2. **`private` is a compile-time guarantee, not a runtime mechanism.** It is enforced at the moment the compiler checks the program, not at the moment a property is written. Since `node` performs no such check, the write goes through — at runtime `capacity` is an ordinary JavaScript property, exactly as public as it was before.

(The one thing that *would* survive erasure is JavaScript's own `#capacity` syntax: `#`-fields are real runtime slots, and writing one from outside throws a `SyntaxError`/`TypeError`. TypeScript's `private` is documentation the compiler enforces; `#private` is the language enforcing it.)

Practical rule: never ignore a red underline — `node` will happily execute code the compiler has already identified as wrong, and the error surfaces as corrupted data instead of a message.

## Part 4 — A Window Into the Object

**Question 3** — `getEnrollmentCount()` returns a **number**: a copy of one fact about the object. The caller can read it, add one to it, print it — none of that touches the course's array, so no rule can be bypassed. It is a *question about the state*, answered in a form the caller cannot corrupt.

`getEnrolledStudents()` would return the **array itself** — a reference to the course's own storage. The caller gets a live handle on the private field and can do `course.getEnrolledStudents().push("Intruder")`, which is bypass attempt 2 with a getter in front of it: `enroll()` is never called, no check runs, and the object's rules are broken without a single red underline. (The same is true of any getter returning a mutable object — a `Date`, a `Map`, an array. Returning a copy, or a scalar like a count, is what keeps the door closed.)

That is the difference between the two: a getter is acceptable when it hands out **information**, and dangerous when it hands out **control of the state**. It is also why a class full of getters and setters is procedural code in OOP syntax — each one opens a small door that the class's behaviour was supposed to be guarding.

## Part 5 — Refactor an "Ask" Caller

The teammate's version, kept here because it no longer compiles against the encapsulated class (none of the four getters exist):

```typescript
if (
  course.getRegistrationOpen() &&
  course.getEnrolledCount() < course.getCapacity() &&
  !course.getStudents().includes(student)
) {
  course.getStudents().push(student);
}
```

Replaced by the Tell version:

```typescript
course.enroll(student);
```

**Question 4** — Invariants this caller can break **today**:

- **Capacity and duplicates are only checked by accident.** The caller re-implements two of the class's rules and, on the last line, pushes **straight into the array** — so `enroll()` never runs. Anything `enroll()` does that this snippet does not faithfully copy is skipped: the closed-registration check is read one moment and the push happens the next (a `closeRegistration()` in between is ignored), and the snippet's `includes` check is only as correct as the developer typing it — one missing `!`, or a comparison done on a different field, and duplicates go in.
- **The array itself escapes.** `getStudents()` hands out the private storage, so the caller can push, `splice`, `clear` or reorder — capacity, duplicates and closed-registration all bypassed at once, exactly like attempt 2.
- **Read-then-write is not atomic.** The three getters read the state at three different moments and the push writes at a fourth; nothing in the class ties them together.

Why it **worsens** as rules are added: every new rule (prerequisite, registration hold, deadline, credit limit) must be copied into **every** caller that talks to the class this way. The rules live in the class, but the decisions live in the callers — so one requirement sentence becomes a shotgun change across the whole registration page and every other page like it, and each copy is a chance to get it wrong. The class's interface also grows with its rules (a new getter per rule), which is the opposite of what encapsulation is for.

The fix is Tell, Don't Ask: one call, `course.enroll(student)`, and the class answers `true` or `false`. All four getters disappear, and every rule is checked in the one place that owns the data.

## Part 6 — A New Domain: The Library

**1. The invariant** — A book is either borrowed or not, and the two facts can never disagree: a book that is borrowed cannot be borrowed again, and a book that is not borrowed cannot be given back. Stated as a predicate: `borrow()` returns `true` only if `borrowed` was `false` before it, and `giveBack()` returns `true` only if it was `true`.

**2. The responsibility** — The **`Book` itself**. It owns the `borrowed` flag, so it is the only entity that can decide, in one place, whether a borrow is legal. No caller checks; every caller asks.

**3. The state** — A `Book` owns its `title` (fixed for its life) and its `borrowed` flag. **Both** fields must be `private`: if `borrowed` were public, the whole class would be pointless, since the only rule it enforces is a rule about that flag.

**4. The behaviour** — `borrow(): boolean` returns `false` and changes nothing when the book is already borrowed; otherwise it sets the flag and returns `true`. `giveBack(): boolean` returns `false` and changes nothing when the book is **not** borrowed (there is nothing to give back); otherwise it clears the flag and returns `true`. Both rules are total: every call does exactly one of "refuse, state unchanged" or "succeed, state updated".

**5. The window** — A read-only query: `isBorrowed(): boolean` (and `getTitle(): string`). Both return copies of information; neither hands out the state. A `getBorrowedFlag()` returning the field itself would be the same as `getStudents()` in Part 4 — acceptable for a `boolean` only because booleans are immutable, but the concept to state is the count: *ask for the fact, not the storage*.

**Prediction 3** — `true` / `false` / `true` / `false`: the first borrow succeeds, the second is refused because the book is already out, the first `giveBack()` succeeds, and the second is refused because the book is not borrowed.

**Question 5** — Attempted bypass, at the bottom of `book.ts`:

```typescript
book.borrowed = true;
```

The editor rejects it with:

```text
Property 'borrowed' is private and only accessible within class 'Book'.
```

(ts(2341)) — the same diagnostic as Part 2. The only way to change the flag is now `borrow()` / `giveBack()`, each of which enforces its rule.