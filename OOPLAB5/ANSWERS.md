# OOP Lab 5 — UML Part 1: Class Diagrams

## Step 1

```mermaid
classDiagram
    class Restaurant {
        -name: string
        -address: string
        +getName() string
    }
```

## Step 2

`Customer` written in `order.ts`; `node order.ts` prints `Awa`.

## Step 3

`MenuItem`, `Dish`, `Drink` added; `describe()` uses the em dash `—` and calls the protected abstract `category()`.

## Step 4

**Prediction 1**

| Line | Will it be underlined in red? Which symbol in the diagrams of Steps 1 and 3 tells you? | The error message |
|---|---|---|
| (a) | Yes. `MenuItem` carries `<<abstract>>` in the Step 3 diagram, so it cannot be instantiated. | `Cannot create an instance of an abstract class.` (TS2511) |
| (b) | Yes. `category()` is marked `#` (protected) in the `MenuItem` box, so only the class and its subclasses may call it. | `Property 'category' is protected and only accessible within class 'MenuItem' and its subclasses.` (TS2445) |
| (c) | Yes. `name` is marked `-` (private) in the Step 1 `Customer` box, so only `Customer` may read it. | `Property 'name' is private and only accessible within class 'Customer'.` (TS2341) |

Note: these are compile-time errors reported by the TypeScript language service; `node` only strips the types, so the file still runs. The diagram was right about all three.

## Step 5

**Question 1**

- (a) **Yes.** The `0..*` at the `Order` end allows a customer to place zero orders.
- (b) **No.** The `1` at the `Customer` end says each order is placed by exactly one customer.
- (c) **Yes.** The `0..*` at the `OrderLine` end says a menu item can be referred to by several order lines.
- (d) **No.** The `1` at the `MenuItem` end says each order line refers to exactly one menu item.

## Step 6

**Question 2** — `MenuItem[]` would leave the quantity nowhere to live: you could not record that Awa ordered **two** Thieboudienne. You would either duplicate the item (and then not know how many) or lose the count, and the subtotal could not be computed. `OrderLine` gives the quantity its own field and its own `subtotal()`.

## Step 7

**Question 3** — The order **owns** its lines: it creates them in `addLine()` and they cannot outlive it, hence the filled diamond at the `Order` end. It only **refers to** a menu item that exists independently on the menu, so the `OrderLine`–`MenuItem` line gets no diamond.

## Step 8

**Question 4**

- (a) **The code is not wrong.** An association does not have to be a field on both sides. `Order` holds `customer: Customer`, which implements the `1` at the `Customer` end; the `0..*` at the `Order` end is a fact about the system (orders exist and can be found), not a required field on `Customer`. The line is simply navigable from `Order` to `Customer`.
- (b) **Neither is wrong, but the diagram is imprecise.** The `1..*` describes a *valid* order, not one at the instant of construction: between `new Order(awa)` and the first `addLine()` the object is still an empty draft. The simplest fix is to change the diagram's multiplicity at the `OrderLine` end to `0..*`. (The alternative is to change the code so the constructor takes the first line, which makes every object valid from birth but is clumsier to use.)

## Part B diagram

```mermaid
classDiagram
    class Trackable {
        <<interface>>
        +location() string
    }
    class Courier {
        -name: string
        -position: string
        +getName() string
        +moveTo(place: string) void
        +location() string
    }
    class DeliveryBike {
        -plate: string
        -gpsFix: string
        +location() string
    }
    class DeliveryZone {
        -name: string
        -couriers: Courier[]
        +getName() string
        +addCourier(courier: Courier) void
        +removeCourier(courier: Courier) boolean
        +firstAvailable() Courier
    }
    class Dispatcher {
        +assign(orderRef: string, zone: DeliveryZone) string
    }
    Trackable <|.. Courier
    Trackable <|.. DeliveryBike
    DeliveryZone "0..*" o-- "0..*" Courier : has
    Dispatcher ..> DeliveryZone : uses
    Dispatcher ..> Courier : uses
```

(`firstAvailable()` and `assign()` can also return `undefined`; the type is shortened because Mermaid does not accept `|` inside a member. If Mermaid rejects `Courier[]`, write `-couriers: Courier` — the `0..*` on the aggregation line already says it is a list.)

## Step 10

**Prediction 2** — the two new output lines are:

```
Moussa
undefined Moussa Médina
```

**Question 5** — A filled diamond (composition) would say the zone **owns** its couriers and destroys them with itself. The test lines `plateau.removeCourier(moussa)`, `medina.addCourier(moussa)` and `moussa.location()` returning `Médina` show that the courier survives its zone and moves to another one: the part lives on its own, so the diamond must be hollow (aggregation).

## Step 11

**Question 6** — For a **solid** line, `Dispatcher` would have to **keep** the zone: a field such as `private zone: DeliveryZone` set once (in the constructor or by a setter) and reused by later calls. A dashed dependency is exactly "used during this call, not stored".

## Step 12

**Question 7** — line numbers refer to the final `dispatch.ts` above.

| Relationship | Line number in `dispatch.ts` | That line of code |
|---|---|---|
| `Courier` realizes `Trackable` | 5 | `class Courier implements Trackable {` |
| `DeliveryBike` realizes `Trackable` | 27 | `class DeliveryBike implements Trackable {` |
| `DeliveryZone` aggregates `Courier` | 43 | `private couriers: Courier[] = [];` |
| `Dispatcher` depends on `DeliveryZone` | 70 | `assign(orderRef: string, zone: DeliveryZone): string \| undefined {` |
| `Dispatcher` depends on `Courier` | 71 | `const courier = zone.firstAvailable();` |

## Step 13

**Prediction 3** — the two new output lines are:

```
6500 6500
26500 26500
```

**Checkpoint 13** — Fatou's total changed because `copy.addExistingLine(order.getLines()[0])` put the **same** `OrderLine` object into both orders. There is one line, referenced twice, so `changeQuantity(10)` through Awa's order changes the quantity Fatou sees as well (25000 + 1500 = 26500 in both).

## Step 14

**Question 8** — The false part is "belongs to **exactly one** order": one line now belongs to two.

- `getLines()` hands the order's parts **out**: it returns the internal array, so outside code gets direct references to lines it does not own and can pass them elsewhere.
- `addExistingLine()` takes a part **in** from outside without creating it: the order no longer creates all of its own lines, so it is no longer their single owner.

(`changeQuantity()` on a shared line then lets one order silently alter another's total.)

## Step 15

`getLines()` and `addExistingLine()` removed; `OrderLine` gained `getItem()` and `getQuantity()` and kept `changeQuantity()`; `Order` gained `copyFrom(other)` and `changeQuantity(index, quantity)`. Output ends with `6500 6500` / `true false` / `26500 6500`.

## Step 16

**Question 9** — The **is-a** test fails first: a courier is not a kind of customer. A customer is the person who orders food; a courier is the person who delivers it, and nothing in the system treats one as the other. The substitution test fails for the same reason — `Order`'s `customer` field and `summary()` must hold the person who placed the order, and a `Courier` there would be nonsense — and the stability test fails too, since `Customer` changes for customer reasons (loyalty, address) and `Courier` for courier reasons (position, zone).

What to draw instead: keep `Courier` and `Customer` as **siblings**. Factor the shared data into an abstract `Person` (name, phone) that both extend, or an interface (`Contactable`) that both realize. Either way there is no triangle from `Courier` to `Customer`.

## Step 17

**Question 10**

```mermaid
classDiagram
    PromoCalculator ..> Order : uses
    Menu "1" *-- "1..*" MenuSection : contains
    MenuSection "0..*" -- "0..*" MenuItem : lists
    Restaurant "0..*" o-- "0..*" Courier : works with
```

| # | Relationship | Reason, in one sentence |
|---|---|---|
| 1 | Dependency (`PromoCalculator ..> Order`) | `apply()` receives an order, reads it and keeps no reference, so the calculator only uses it during the call. |
| 2 | Composition (`Menu *-- MenuSection`) | The menu creates its sections and a section means nothing outside its menu, so it is owned and dies with it. |
| 3 | Association (`MenuSection -- MenuItem`) | A menu item lives on its own and is shared — Bissap is in "Drinks" and in "Lunch deals" — so neither end owns the other. |
| 4 | Aggregation (`Restaurant o-- Courier`) | The restaurant holds a collection of couriers, but a courier lives on independently and may work for several restaurants. |

## Step 18

Nine boxes, attributes only, no lines:

```mermaid
classDiagram
    class Vehicle {
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
```

## Step 19

`Vehicle` is abstract (no plain vehicle exists); `Insurable` is the interface for `insuranceExpiry()`, realized by `Vehicle` and by `Driver`, which share no superclass.

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
```

## Step 20

Associations with a multiplicity at both ends; no `Driver`–`Vehicle` line, because a driver drives a vehicle only *through* a trip.

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "0..*" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
```

## Step 21

Tickets are composed in their trip (a ticket means nothing without it and belongs to one trip only); stops are aggregated into the route (Colobane is used by several routes); the fare calculator only depends on the route.

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "0..*" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : contains
    Route "0..*" o-- "1..*" Stop : ordered stops
    FareCalculator ..> Route : uses
```

## Part E — working diagram

The working diagram, complete after Step 21:

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "0..*" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : contains
    Route "0..*" o-- "1..*" Stop : ordered stops
    FareCalculator ..> Route : uses
```

## Part E — first draft

Frozen copy, not edited again:

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "0..*" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : contains
    Route "0..*" o-- "1..*" Stop : ordered stops
    FareCalculator ..> Route : uses
```

## Part E — final

```mermaid
classDiagram
    class Vehicle {
        <<abstract>>
        -plateNumber: string
        -seatingCapacity: number
        +getPlateNumber() string
        +getSeatingCapacity() number
    }
    class Minibus
    class Taxi {
        -farePerKm: number
    }
    class Insurable {
        <<interface>>
        +insuranceExpiry() Date
    }
    class Route {
        -name: string
    }
    class Stop {
        -name: string
    }
    class Driver {
        -name: string
        -licenceNumber: string
        +insuranceExpiry() Date
    }
    class Trip {
        -date: Date
    }
    class Ticket {
        -number: string
        -price: number
    }
    class FareCalculator {
        +compute(route: Route, stops: number) number
    }
    Vehicle <|-- Minibus
    Vehicle <|-- Taxi
    Insurable <|.. Vehicle
    Insurable <|.. Driver
    Minibus "0..*" -- "1" Route : serves
    Trip "0..*" -- "1" Driver : driven by
    Trip "0..*" -- "1" Vehicle : uses
    Trip "0..*" -- "1" Route : follows
    Trip "1" *-- "0..*" Ticket : contains
    Route "0..*" o-- "1..*" Stop : ordered stops
    FareCalculator ..> Route : uses
```

**Question 11**

| Classes | Relationship | Requirement sentence that justifies it |
|---|---|---|
| `Minibus`, `Vehicle` | Generalization | "Each vehicle is either a minibus … or a taxi" |
| `Taxi`, `Vehicle` | Generalization | "Each vehicle is either a minibus … or a taxi" |
| `Vehicle`, `Insurable` | Realization | "Vehicles and drivers must both be able to report `insuranceExpiry(): Date`" |
| `Driver`, `Insurable` | Realization | "Vehicles and drivers must both be able to report `insuranceExpiry(): Date`" |
| `Minibus`, `Route` | Association | "Each vehicle is either a minibus (which serves one fixed route)" |
| `Trip`, `Driver` | Association | "A trip records a date, the driver, the vehicle and the route. A driver makes many trips" |
| `Trip`, `Vehicle` | Association | "… the driver, the vehicle and the route. … and so does a vehicle" |
| `Trip`, `Route` | Association | "A trip records a date, the driver, the vehicle and the route" |
| `Trip`, `Ticket` | Composition | "A ticket … belongs to exactly one trip, and means nothing without it" |
| `Route`, `Stop` | Aggregation | "A route has a name and an ordered list of stops. The same stop, for example Colobane, is used by several routes" |
| `FareCalculator`, `Route` | Dependency | "A fare calculator computes a ticket price from a route and a number of stops travelled. It keeps nothing" |

**(a)** Hardest to choose: `Route`–`Stop`. Composition looked right — a route *has* an ordered list of stops — but "the same stop … is used by several routes" rules out ownership, so it must be aggregation with a hollow diamond at `Route`. The `Trip`–`Ticket` composition was easy by contrast, because a ticket explicitly "means nothing without" its trip.

**(b)** Two things changed between the first draft and the final:

1. `Minibus`–`Route`: the draft had `0..*` at the `Route` end (a minibus could serve several routes); the final has `1`, because the requirement says a minibus serves **one fixed** route.
2. `Route`–`Stop`: the draft had `1`–`0..*`; the final has `0..*` at the `Route` end and `1..*` at the `Stop` end, because one route has at least one stop, and the same stop is used by several routes.