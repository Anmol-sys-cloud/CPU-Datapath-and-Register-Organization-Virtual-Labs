## 1. CPU Datapath and Register Organization

The **Central Processing Unit (CPU)** executes instructions by moving data between internal registers, performing arithmetic or logic operations in the **Arithmetic Logic Unit (ALU)**, and communicating with main memory. The interconnected collection of registers, buses, and functional units that perform these data operations is called the **CPU Datapath**.

---

## 2. Single-Bus Architecture

In a **single-bus CPU organization**, all registers and the ALU are connected through **one shared internal data bus**:

```
   +------+   +------+   +------+   +------+
   |  PC  |   | MAR  |   | MDR  |   |  IR  |
   +--+---+   +--+---+   +--+---+   +--+---+
      |          |          |          |
======+==========+==========+==========+======  <-- Single Internal Bus
      |          |          |          |
   +--+---+   +--+---+   +--+---+   +--+---+
   |  R0  |   |  R1  |   |  R2  |   |  Y   |
   +------+   +------+   +--+---+   +--+---+
                            |          |
                            |     +----+----+
                            |     |   ALU   |
                            |     +----+----+
                            |          |
                            |     +----+----+
                            +-----|    Z    |
                                  +---------+
```

**Key Rule of a Single Bus:**
- At any given clock cycle (control step), **at most ONE register** (or `Z`) may place its value onto the bus (`*out` signal).
- Enabling **two or more output signals** simultaneously causes **bus contention** (an illegal control combination).
- **One or more input signals** (`*in`) may be enabled in the same step to latch the value currently on the bus.

---

## 3. Registers in the Datapath

### 3.1 General-Purpose Registers (`R0`–`R3`)
General-purpose registers store operands, intermediate values, and results during instruction execution.
- Each register `Ri` has two control signals:
  - `Ri_out`: Places the contents of `Ri` onto the internal bus.
  - `Ri_in`: Loads the data on the internal bus into `Ri` at the clock edge.

### 3.2 Special-Purpose Registers
| Register | Full Name | Purpose |
| :--- | :--- | :--- |
| `PC` | Program Counter | Holds the memory address of the **next instruction** to be fetched. |
| `MAR` | Memory Address Register | Holds the **memory address** for a Read or Write operation. |
| `MDR` | Memory Data Register | Holds the **data** read from or to be written to memory. |
| `IR` | Instruction Register | Holds the **currently fetched instruction** for decoding. |

### 3.3 Temporary Registers (`Y` and `Z`)
Because a single bus can carry only **one** operand at a time, the ALU needs temporary storage for binary operations (such as `A + B`):
- **Register `Y` (`Yin`)**: Latches the **first operand** from the bus and feeds it to the ALU's `A` input.
- **ALU `B` Input**: Connected directly to the internal bus for the **second operand**.
- **Register `Z` (`Zin`, `Zout`)**: Latches the **ALU output** (`Zin`) so it does not overwrite the bus while the second operand is still on the bus. In the next step, `Zout` places the result onto the bus.

---

## 4. ALU and Its Operations

The **Arithmetic Logic Unit (ALU)** performs arithmetic and logic operations on its two inputs (`Y` and `Bus`):
- `ADD`: `Z <- Y + Bus`
- `SUB`: `Z <- Y - Bus`
- `AND`: `Z <- Y & Bus`
- `OR`: `Z <- Y | Bus`
- `INC`: `Z <- Bus + 1` (used for incrementing `PC` or a register)
- `PASS`: `Z <- Bus` (passes the bus value through)

---

## 5. Control Signals and Register Transfer Notation (RTL)

A **micro-operation** is an elementary operation executed in one clock cycle, written in **Register Transfer Language (RTL)**:

| Micro-operation | Active Control Signals | RTL Notation |
| :--- | :--- | :--- |
| Move `R1` to `R2` | `R1_out`, `R2_in` | `R2 <- [R1]` |
| Load `Y` from `R0` | `R0_out`, `Yin` | `Y <- [R0]` |
| Add `Y` and `R1` into `Z` | `R1_out`, `ALU = ADD`, `Zin` | `Z <- [Y] + [R1]` |
| Store `Z` into `R2` | `Zout`, `R2_in` | `R2 <- [Z]` |
| Memory Read | `PC_out`, `MARin`, `Read` | `MAR <- [PC]; MDR <- M[[MAR]]` |

### Example: Adding `R0` and `R1` and Storing in `R2` (`R2 <- [R0] + [R1]`)
1. **Step T1:** `R0_out, Yin` &rarr; `Y <- [R0]`
2. **Step T2:** `R1_out, ALU = ADD, Zin` &rarr; `Z <- [Y] + [R1]`
3. **Step T3:** `Zout, R2_in` &rarr; `R2 <- [Z]`
