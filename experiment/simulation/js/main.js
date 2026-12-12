/**
 * Single-Bus CPU Datapath & Register Organization Simulator
 * Implements live register transfers, ALU operations, memory read/write,
 * illegal control signal detection, and 3 guided exercises.
 */
(function () {
  const TOP_REGS = ["PC", "MAR", "MDR", "IR", "Y"];
  const BOTTOM_REGS = ["R0", "R1", "R2", "R3", "Z"];
  const OUT_SIGNALS = ["R0_out", "R1_out", "R2_out", "R3_out", "PC_out", "MDR_out", "Z_out"];
  const IN_SIGNALS = ["R0_in", "R1_in", "R2_in", "R3_in", "PC_in", "MAR_in", "MDR_in", "IR_in", "Y_in", "Z_in"];

  const INITIAL_STATE = {
    regs: {
      R0: 12,
      R1: 8,
      R2: 0,
      R3: 0,
      PC: 2,
      MAR: 0,
      MDR: 0,
      IR: 0,
      Y: 0,
      Z: 0
    },
    memory: [10, 25, 42, 15, 7, 99, 64, 31]
  };

  const EXERCISES = {
    ex1: {
      title: "Exercise 1: Register-to-Register Transfer (R2 <- [R1])",
      steps: [
        {
          desc: "Step 1 of 1: Place R1 onto the bus (R1_out) and latch into R2 (R2_in).",
          out: ["R1_out"],
          in: ["R2_in"],
          read: false,
          write: false
        }
      ]
    },
    ex2: {
      title: "Exercise 2: ALU Addition (R2 <- [R0] + [R1])",
      steps: [
        {
          desc: "Step 1 of 3: Load R0 into temporary register Y (R0_out, Y_in).",
          out: ["R0_out"],
          in: ["Y_in"],
          read: false,
          write: false
        },
        {
          desc: "Step 2 of 3: Place R1 on the bus, select ALU = ADD, and latch result into Z (R1_out, Z_in, ALU=ADD).",
          out: ["R1_out"],
          in: ["Z_in"],
          alu: "ADD",
          read: false,
          write: false
        },
        {
          desc: "Step 3 of 3: Transfer result from Z to R2 (Z_out, R2_in).",
          out: ["Z_out"],
          in: ["R2_in"],
          read: false,
          write: false
        }
      ]
    },
    ex3: {
      title: "Exercise 3: Memory Read into Register (R3 <- M[[PC]])",
      steps: [
        {
          desc: "Step 1 of 3: Copy PC to MAR (PC_out, MAR_in).",
          out: ["PC_out"],
          in: ["MAR_in"],
          read: false,
          write: false
        },
        {
          desc: "Step 2 of 3: Activate Memory Read to load M[MAR] into MDR (Read).",
          out: [],
          in: [],
          read: true,
          write: false
        },
        {
          desc: "Step 3 of 3: Transfer MDR to R3 (MDR_out, R3_in).",
          out: ["MDR_out"],
          in: ["R3_in"],
          read: false,
          write: false
        }
      ]
    },
    free: {
      title: "Free Exploration Mode",
      steps: []
    }
  };

  let state = cloneInitialState();
  let stepCount = 0;
  let currentExercise = "ex1";
  let exStepIndex = 0;
  let lastUpdated = new Set();
  let lastDriving = null;
  let lastBusVal = null;

  // DOM References
  const regGridTop = document.getElementById("reg-grid-top");
  const regGridBottom = document.getElementById("reg-grid-bottom");
  const busBar = document.getElementById("bus-bar");
  const aluYVal = document.getElementById("alu-y-val");
  const aluBusVal = document.getElementById("alu-bus-val");
  const aluOpDisplay = document.getElementById("alu-op-display");
  const aluResDisplay = document.getElementById("alu-res-display");
  const outSignalsEl = document.getElementById("out-signals");
  const inSignalsEl = document.getElementById("in-signals");
  const aluOpSelect = document.getElementById("alu-op-select");
  const sigRead = document.getElementById("sig-read");
  const sigWrite = document.getElementById("sig-write");
  const memTbody = document.getElementById("mem-tbody");
  const logList = document.getElementById("log-list");
  const alertBox = document.getElementById("alert-box");
  const exerciseSelect = document.getElementById("exercise-select");
  const exerciseBanner = document.getElementById("exercise-banner");

  function cloneInitialState() {
    return {
      regs: Object.assign({}, INITIAL_STATE.regs),
      memory: INITIAL_STATE.memory.slice()
    };
  }

  function toHex(val) {
    const masked = val & 0xffff;
    return "0x" + masked.toString(16).toUpperCase().padStart(4, "0");
  }

  function buildSignalCheckboxes() {
    outSignalsEl.innerHTML = OUT_SIGNALS.map(
      (sig) => `<label class="ctrl-pill"><input type="checkbox" name="out_sig" value="${sig}" /> ${sig}</label>`
    ).join("");

    inSignalsEl.innerHTML = IN_SIGNALS.map(
      (sig) => `<label class="ctrl-pill"><input type="checkbox" name="in_sig" value="${sig}" /> ${sig}</label>`
    ).join("");
  }

  function renderRegisters() {
    function cardHtml(name) {
      const val = state.regs[name];
      const classes = ["reg-card"];
      if (lastUpdated.has(name)) classes.push("updated");
      if (lastDriving === name) classes.push("driving");
      return `
        <div class="${classes.join(" ")}">
          <div class="reg-name">${name}</div>
          <div class="reg-val">${val}</div>
          <div class="reg-hex">${toHex(val)}</div>
        </div>
      `;
    }
    regGridTop.innerHTML = TOP_REGS.map(cardHtml).join("");
    regGridBottom.innerHTML = BOTTOM_REGS.map(cardHtml).join("");

    if (lastDriving !== null && lastBusVal !== null) {
      busBar.className = "bus-bar active";
      busBar.textContent = `Internal Bus: ${lastBusVal} (${toHex(lastBusVal)}) driven by ${lastDriving}_out`;
    } else {
      busBar.className = "bus-bar";
      busBar.textContent = "Internal Bus: IDLE (No active output)";
    }

    aluYVal.textContent = state.regs.Y;
    aluBusVal.textContent = lastBusVal !== null ? lastBusVal : "-";
    aluOpDisplay.textContent = aluOpSelect.value;
    aluResDisplay.textContent = state.regs.Z;
  }

  function renderMemory() {
    memTbody.innerHTML = state.memory
      .map(
        (val, addr) => `
      <tr>
        <td>${addr}</td>
        <td>${val}</td>
        <td>${toHex(val)}</td>
      </tr>`
      )
      .join("");
  }

  function renderExerciseBanner() {
    const ex = EXERCISES[currentExercise];
    if (currentExercise === "free") {
      exerciseBanner.className = "exercise-banner";
      exerciseBanner.innerHTML = `<span><strong>${ex.title}:</strong> Toggle any control signals and click <strong>Execute Step</strong> to observe datapath behavior.</span>`;
      return;
    }

    if (exStepIndex >= ex.steps.length) {
      exerciseBanner.className = "exercise-banner completed";
      exerciseBanner.innerHTML = `<span><strong>${ex.title} &mdash; Completed!</strong> All micro-operations executed accurately. Select another exercise or click Reset.</span>`;
      return;
    }

    exerciseBanner.className = "exercise-banner";
    exerciseBanner.innerHTML = `<span><strong>${ex.title}</strong><br/>${ex.steps[exStepIndex].desc}</span>`;
  }

  function showAlert(msg, type) {
    alertBox.hidden = false;
    alertBox.className = `alert-box ${type}`;
    alertBox.textContent = msg;
  }

  function clearAlert() {
    alertBox.hidden = true;
    alertBox.textContent = "";
  }

  function addLog(text) {
    const div = document.createElement("div");
    div.className = "log-entry";
    div.textContent = text;
    logList.prepend(div);
  }

  function getSelectedSignals() {
    const out = Array.from(document.querySelectorAll('input[name="out_sig"]:checked')).map((el) => el.value);
    const ins = Array.from(document.querySelectorAll('input[name="in_sig"]:checked')).map((el) => el.value);
    return {
      out,
      ins,
      alu: aluOpSelect.value,
      read: sigRead.checked,
      write: sigWrite.checked
    };
  }

  function clearSignalSelections() {
    document.querySelectorAll('input[name="out_sig"], input[name="in_sig"]').forEach((el) => {
      el.checked = false;
    });
    sigRead.checked = false;
    sigWrite.checked = false;
    aluOpSelect.value = "PASS";
  }

  function computeAlu(op, yVal, busVal) {
    switch (op) {
      case "ADD": return yVal + busVal;
      case "SUB": return yVal - busVal;
      case "AND": return yVal & busVal;
      case "OR":  return yVal | busVal;
      case "INC": return busVal + 1;
      case "PASS":
      default:    return busVal;
    }
  }

  function validateSignals(sig) {
    if (sig.out.length > 1) {
      return `Bus Contention Error: Multiple output signals active (${sig.out.join(", ")}). Only ONE *_out signal may drive the single bus per cycle.`;
    }
    if (sig.read && sig.write) {
      return "Memory Control Error: Read and Write cannot be active in the same clock cycle.";
    }
    if (sig.read && sig.ins.includes("MDR_in")) {
      return "Write Conflict Error: Memory Read writes to MDR, so MDR_in cannot also latch from the bus in the same cycle.";
    }
    if (sig.out.length === 0 && sig.ins.length > 0) {
      return `Missing Bus Source Error: Input signal(s) (${sig.ins.join(", ")}) selected, but no *_out signal is driving the bus.`;
    }
    if (sig.out.length === 0 && !sig.read && !sig.write) {
      return "No Control Signals Active: Select at least one valid micro-operation before executing.";
    }
    return null;
  }

  function checkExerciseProgress(sig) {
    if (currentExercise === "free") return;
    const ex = EXERCISES[currentExercise];
    if (exStepIndex >= ex.steps.length) return;

    const expected = ex.steps[exStepIndex];
    const outMatch =
      sig.out.length === expected.out.length &&
      expected.out.every((s) => sig.out.includes(s));
    const inMatch =
      sig.ins.length === expected.ins.length &&
      expected.ins.every((s) => sig.ins.includes(s));
    const readMatch = sig.read === expected.read;
    const writeMatch = sig.write === expected.write;
    const aluMatch = !expected.alu || sig.alu === expected.alu;

    if (outMatch && inMatch && readMatch && writeMatch && aluMatch) {
      exStepIndex++;
      renderExerciseBanner();
      if (exStepIndex >= ex.steps.length) {
        showAlert(`Exercise completed! Result verified.`, "success");
      }
    } else {
      showAlert("Step executed, but it did not match the expected guided step. Check the instruction banner.", "error");
    }
  }

  function executeStep() {
    clearAlert();
    const sig = getSelectedSignals();
    const err = validateSignals(sig);
    if (err) {
      showAlert(err, "error");
      addLog(`[BLOCKED] ${err}`);
      return;
    }

    stepCount++;
    lastUpdated = new Set();
    lastDriving = null;
    lastBusVal = null;

    const rtlParts = [];

    // 1. Drive bus if an *_out signal is active
    if (sig.out.length === 1) {
      const srcReg = sig.out[0].replace("_out", "");
      lastDriving = srcReg;
      lastBusVal = state.regs[srcReg];
    }

    // 2. Latch bus into *_in registers
    sig.ins.forEach((inSig) => {
      const dstReg = inSig.replace("_in", "");
      if (dstReg === "Z") {
        state.regs.Z = computeAlu(sig.alu, state.regs.Y, lastBusVal);
        lastUpdated.add("Z");
        rtlParts.push(`Z <- ${sig.alu}(Y, ${lastDriving}) = ${state.regs.Z}`);
      } else {
        state.regs[dstReg] = lastBusVal;
        lastUpdated.add(dstReg);
        rtlParts.push(`${dstReg} <- [${lastDriving}] (${lastBusVal})`);
      }
    });

    // 3. Memory Read / Write
    if (sig.read) {
      const addr = state.regs.MAR;
      if (addr < 0 || addr >= state.memory.length) {
        showAlert(`Memory Address Out of Bounds: MAR = ${addr} (valid: 0–${state.memory.length - 1}).`, "error");
        return;
      }
      state.regs.MDR = state.memory[addr];
      lastUpdated.add("MDR");
      rtlParts.push(`MDR <- M[${addr}] (${state.regs.MDR})`);
    }

    if (sig.write) {
      const addr = state.regs.MAR;
      if (addr < 0 || addr >= state.memory.length) {
        showAlert(`Memory Address Out of Bounds: MAR = ${addr} (valid: 0–${state.memory.length - 1}).`, "error");
        return;
      }
      state.memory[addr] = state.regs.MDR;
      rtlParts.push(`M[${addr}] <- [MDR] (${state.regs.MDR})`);
    }

    addLog(`T${stepCount}: ${rtlParts.join("; ")}`);
    renderRegisters();
    renderMemory();
    checkExerciseProgress(sig);
    clearSignalSelections();
  }

  function resetSimulator() {
    state = cloneInitialState();
    stepCount = 0;
    exStepIndex = 0;
    lastUpdated = new Set();
    lastDriving = null;
    lastBusVal = null;
    clearAlert();
    clearSignalSelections();
    renderRegisters();
    renderMemory();
    renderExerciseBanner();
    logList.innerHTML = `<div class="log-entry">Simulator reset. Ready for ${EXERCISES[currentExercise].title}.</div>`;
  }

  // Event Listeners
  document.getElementById("exec-btn").addEventListener("click", executeStep);
  document.getElementById("clear-sig-btn").addEventListener("click", () => {
    clearAlert();
    clearSignalSelections();
  });
  document.getElementById("reset-btn").addEventListener("click", resetSimulator);
  exerciseSelect.addEventListener("change", (e) => {
    currentExercise = e.target.value;
    resetSimulator();
  });

  // Initialize
  buildSignalCheckboxes();
  renderRegisters();
  renderMemory();
  renderExerciseBanner();
})();
