### Procedure for the CPU Datapath and Register Organization Simulator

1. **Open the Simulation:**
   Navigate to the **Simulation** tab from the left sidebar to launch the interactive Single-Bus CPU Datapath Simulator.

2. **Inspect Initial Register & Memory Values:**
   Observe the initial values in the General-Purpose Registers (`R0`, `R1`, `R2`, `R3`), Special-Purpose Registers (`PC`, `MAR`, `MDR`, `IR`), Temporary Registers (`Y`, `Z`), and the Main Memory table. You can also edit register or memory values in **Free Mode** before running a step.

3. **Select a Guided Exercise (or Free Mode):**
   Choose one of the three guided exercises from the Exercise Selector:
   - **Exercise 1:** Register-to-Register Transfer (`R2 <- [R1]`)
   - **Exercise 2:** ALU Addition (`R2 <- [R0] + [R1]`)
   - **Exercise 3:** Memory Read into Register (`MDR <- M[[PC]]`, then `R3 <- [MDR]`)
   - **Free Mode:** Experiment freely with any valid or invalid control signal combination.

4. **Select Control Signals for the Current Step:**
   Use the **Control Signals Panel** to toggle:
   - **Bus Output (`*out`):** Select at most **one** output signal (e.g., `R0_out`, `R1_out`, `Zout`, `PC_out`, `MDR_out`).
   - **Bus Input (`*in`):** Select one or more destination input signals (e.g., `Yin`, `Zin`, `R2_in`, `MARin`, `MDRin`, `IRin`, `PCin`).
   - **ALU Operation:** Choose `PASS`, `ADD`, `SUB`, `AND`, `OR`, or `INC` when `Zin` is active.
   - **Memory Control:** Toggle `Read` (loads `M[MAR]` into `MDR`) or `Write` (stores `MDR` into `M[MAR]`).

5. **Execute the Control Step:**
   Click **Execute Step** to run one clock cycle.
   - If an **illegal control combination** is selected (such as two `*out` signals active simultaneously causing bus contention, or `Read` and `Write` active together), the simulator will block execution and display a clear **Error / Contention Alert**.
   - Otherwise, the **Internal Bus** highlights the active data transfer, registers update with their new values, and the **Execution Log** records the RTL micro-operation.

6. **Verify Results & Repeat:**
   - In **Guided Exercise** mode, the simulator checks whether your control signals match the expected step and notifies you when the exercise is completed.
   - Click **Reset** at any time to restore initial register and memory values and try another exercise.
