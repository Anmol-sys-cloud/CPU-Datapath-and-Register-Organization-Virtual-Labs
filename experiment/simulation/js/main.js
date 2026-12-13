(() => {
  "use strict";

  const REG_NAMES = ["PC", "MAR", "MDR", "IR", "R0", "R1", "R2", "R3", "Y", "Z"];

  const NODE_POS = {
    PC:  { x: 275, y: 66,  busY: 66 },
    MAR: { x: 275, y: 140, busY: 140 },
    MDR: { x: 275, y: 214, busY: 214 },
    IR:  { x: 275, y: 288, busY: 288 },
    R0:  { x: 575, y: 66,  busY: 66 },
    R1:  { x: 575, y: 132, busY: 132 },
    R2:  { x: 575, y: 198, busY: 198 },
    R3:  { x: 575, y: 264, busY: 264 },
    Y:   { x: 575, y: 342, busY: 342 },
    Z:   { x: 575, y: 450, busY: 450 },
    ALU: { x: 741, y: 435, busY: 396 },
    MEM: { x: 82,  y: 214, busY: 214 }
  };

  const EXERCISES = {
    ex1: {
      title: "Exercise 1: Register Transfer (R2 \u2190 R1)",
      desc: "Copy the value inside R1 (25 / 0x19) into R2 in one clock step.",
      hint: "Select R1_out and R2_in, then click Execute Step.",
      regs: { PC: 0, MAR: 0, MDR: 0, IR: 0, R0: 10, R1: 25, R2: 0, R3: 0, Y: 0, Z: 0 },
      mem: [100, 200, 42, 75, 15, 30, 0, 0],
      checkGoal: (s) => s.regs.R2 === 25,
      steps: [
        {
          out: ["R1_out"], in: ["R2_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Copies R1 (25) onto the internal bus and stores it into R2.",
          why: "To move data between two registers on a single bus, open one sender (*_out) and one receiver (*_in) in the same clock cycle."
        }
      ]
    },
    ex2: {
      title: "Exercise 2: ALU Addition (R2 \u2190 R0 + R1)",
      desc: "Add R0 (12) and R1 (18) and store the sum (30 / 0x1E) into R2.",
      hint: "T1: R0_out, Y_in | T2: R1_out, ALU=ADD, Z_in | T3: Z_out, R2_in.",
      regs: { PC: 0, MAR: 0, MDR: 0, IR: 0, R0: 12, R1: 18, R2: 0, R3: 0, Y: 0, Z: 0 },
      mem: [100, 200, 42, 75, 15, 30, 0, 0],
      checkGoal: (s) => s.regs.R2 === 30,
      steps: [
        {
          out: ["R0_out"], in: ["Y_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Moves R0 (12) onto the bus and saves it in temporary register Y.",
          why: "The ALU needs two inputs at the same time, but our single bus carries only one number per step. Parking R0 in Y frees the bus for R1."
        },
        {
          out: ["R1_out"], in: ["Z_in"], alu: "ADD", muxA: "Y", memRead: false, memWrite: false,
          what: "Places R1 (18) on the bus, computes Y + R1 (30) in the ALU, and latches 30 into Z.",
          why: "Temporary register Z holds the ALU answer safely so it does not loop back onto the busy bus."
        },
        {
          out: ["Z_out"], in: ["R2_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Sends the latched sum (30) from Z across the bus into R2.",
          why: "Completes the addition by delivering the final answer from Z into destination register R2."
        }
      ]
    },
    ex3: {
      title: "Exercise 3: Memory Read (R3 \u2190 Mem[PC])",
      desc: "Read the value stored at memory address PC (PC = 2, Mem[2] = 42) and load it into R3.",
      hint: "T1: PC_out, MAR_in | T2: Read (MEM_READ) | T3: MDR_out, R3_in.",
      regs: { PC: 2, MAR: 0, MDR: 0, IR: 0, R0: 0, R1: 0, R2: 0, R3: 0, Y: 0, Z: 0 },
      mem: [10, 20, 42, 75, 15, 30, 0, 0],
      checkGoal: (s) => s.regs.R3 === 42,
      steps: [
        {
          out: ["PC_out"], in: ["MAR_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Copies address PC (2) into MAR (Memory Address Register).",
          why: "Main Memory sits outside the CPU and needs to know which address slot to look up before it can read data."
        },
        {
          out: [], in: [], alu: "NONE", muxA: "Y", memRead: true, memWrite: false,
          what: "Reads Mem[2] (42) from Main Memory into MDR.",
          why: "Memory cannot write directly onto the internal bus; data arrives in the MDR mailbox first."
        },
        {
          out: ["MDR_out"], in: ["R3_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Transfers the fetched value (42) from MDR across the bus into R3.",
          why: "Now that the memory word is safely in MDR, we can move it into general-purpose register R3."
        }
      ]
    },
    ex4: {
      title: "Exercise 4: Instruction Fetch & PC+1 (IR \u2190 Mem[PC], PC \u2190 PC+1)",
      desc: "Fetch the instruction at Mem[PC] (PC = 1, Mem[1] = 0x24 / 36) into IR and increment PC to 2.",
      hint: "T1: PC_out, MAR_in, MuxA=+1, ALU=ADD, Z_in | T2: MEM_READ, Z_out, PC_in | T3: MDR_out, IR_in.",
      regs: { PC: 1, MAR: 0, MDR: 0, IR: 0, R0: 0, R1: 0, R2: 0, R3: 0, Y: 0, Z: 0 },
      mem: [16, 36, 48, 64, 0, 0, 0, 0],
      checkGoal: (s) => s.regs.IR === 36 && s.regs.PC === 2,
      steps: [
        {
          out: ["PC_out"], in: ["MAR_in", "Z_in"], alu: "ADD", muxA: "CONST_1", memRead: false, memWrite: false,
          what: "Sends PC (1) to MAR AND computes 1 + PC = 2 into Z at the same time.",
          why: "While PC is on the bus heading to MAR, reusing it with Mux A (+1) prepares the next PC address in parallel."
        },
        {
          out: ["Z_out"], in: ["PC_in"], alu: "NONE", muxA: "Y", memRead: true, memWrite: false,
          what: "Fetches Mem[1] (36) into MDR while updating PC from Z (2).",
          why: "Memory Read uses the external memory wires while Z \u2192 PC uses the internal bus, saving a whole clock cycle."
        },
        {
          out: ["MDR_out"], in: ["IR_in"], alu: "NONE", muxA: "Y", memRead: false, memWrite: false,
          what: "Moves the fetched instruction (36) from MDR into IR.",
          why: "IR (Instruction Register) must hold the fetched instruction so the CPU can decode and run it next."
        }
      ]
    },
    free: {
      title: "Free Exploration Mode",
      desc: "Click any register box or memory cell to edit its value, then test any micro-operation or illegal combination.",
      hint: "Try clicking two *_out buttons at once to observe Bus Contention detection!",
      regs: { PC: 0, MAR: 0, MDR: 0, IR: 0, R0: 10, R1: 20, R2: 30, R3: 40, Y: 0, Z: 0 },
      mem: [11, 22, 33, 44, 55, 66, 77, 88],
      checkGoal: null,
      steps: []
    }
  };

  // ==================== STATE ====================
  const state = {
    mode: "ex1",
    regs: {},
    mem: [],
    stepCount: 0,
    lastBusVal: null,
    lastChangedRegs: new Set(),
    lastChangedMem: new Set(),
    history: [],
    activeOut: new Set(),
    activeIn: new Set(),
    memRead: false,
    memWrite: false,
    aluOp: "NONE",
    muxA: "Y",
    speed: 1,
    lastExecutedInfo: null,
    autoRunTimer: null
  };

  const hex8 = (v) => "0x" + ((v & 0xFFFF) >>> 0).toString(16).toUpperCase().padStart(2, "0");
  const fmtVal = (v) => {
    const u = (v & 0xFFFF) >>> 0;
    return `${u} (${hex8(u)})`;
  };

  // ==================== DOM ELEMENTS ====================
  const exerciseSelect = document.getElementById("exercise-select");
  const speedSelect = document.getElementById("speed-select");
  const hintBtn = document.getElementById("hint-btn");
  const autoRunBtn = document.getElementById("autorun-btn");
  const resetBtn = document.getElementById("reset-btn");
  const execBtn = document.getElementById("exec-btn");
  const undoBtn = document.getElementById("undo-btn");
  const clearSigBtn = document.getElementById("clear-sig-btn");
  const aluOpSelect = document.getElementById("alu-op-select");
  const muxASelect = document.getElementById("mux-a-select");
  const exerciseBanner = document.getElementById("exercise-banner");
  const goalTitle = document.getElementById("goal-title");
  const goalDesc = document.getElementById("goal-desc");
  const goalHint = document.getElementById("goal-hint");
  const goalStatus = document.getElementById("goal-status");
  const nextStepLabel = document.getElementById("next-step-label");
  const alertBox = document.getElementById("alert-box");
  const stepExplainerBody = document.getElementById("step-explainer-body");
  const memTbody = document.getElementById("mem-tbody");
  const editNote = document.getElementById("edit-note");
  const logList = document.getElementById("log-list");

  // ==================== VALIDATION & EXPLANATION ====================
  function analyzeSignals() {
    const outs = [...state.activeOut];
    const ins = [...state.activeIn];
    const busIns = ins.filter((s) => s !== "Z_in");
    const hasZIn = state.activeIn.has("Z_in");
    const errors = [];
    const rtlParts = [];

    const idle = outs.length === 0 && ins.length === 0 && state.aluOp === "NONE" && !state.memRead && !state.memWrite;
    if (idle) return { valid: false, idle: true, errors: [], rtl: "" };

    if (outs.length > 1) {
      errors.push(`Bus Contention: Multiple *_out drivers active (${outs.join(", ")}). Only 1 register can drive the bus per cycle.`);
    }
    if (state.memRead && state.memWrite) {
      errors.push("Memory Conflict: Cannot assert MEM_READ and MEM_WRITE in the same step.");
    }
    if (state.memRead && state.activeIn.has("MDR_in")) {
      errors.push("MDR Conflict: MEM_READ (Memory \u2192 MDR) and MDR_in (Bus \u2192 MDR) cannot write to MDR simultaneously.");
    }
    if (state.memRead && state.activeOut.has("MDR_out")) {
      errors.push("Timing Conflict: Cannot drive MDR_out onto the bus while MEM_READ is still fetching Mem[MAR].");
    }
    if (state.memWrite && state.activeIn.has("MDR_in")) {
      errors.push("Timing Conflict: Cannot write MDR to memory while MDR_in is latching new bus data.");
    }
    if (state.activeOut.has("Z_out") && hasZIn) {
      errors.push("ALU Feedback Conflict: Z_out and Z_in active together creates a combinational loop.");
    }
    if (busIns.length > 0 && outs.length === 0) {
      errors.push(`Floating Bus: ${busIns.join(", ")} enabled without any *_out signal driving the bus.`);
    }
    if (state.aluOp !== "NONE") {
      if (outs.length === 0) errors.push(`ALU Missing Input B: ALU=${state.aluOp} needs one *_out signal on the bus.`);
      if (!hasZIn) errors.push(`ALU Output Lost: ALU=${state.aluOp} requires Z_in to latch the result.`);
    } else if (hasZIn) {
      errors.push("Missing ALU Operation: Z_in is active, but ALU Operation is NONE.");
    }
    if ((state.memRead || state.memWrite) && state.regs.MAR >= state.mem.length) {
      errors.push(`Address Out of Bounds: MAR (${state.regs.MAR}) exceeds memory range (0\u2013${state.mem.length - 1}).`);
    }

    const srcReg = outs.length === 1 ? outs[0].replace("_out", "") : null;
    if (srcReg && busIns.length > 0) {
      rtlParts.push(`${busIns.map((s) => s.replace("_in", "")).join(", ")} \u2190 ${srcReg}`);
    }
    if (state.aluOp !== "NONE" && hasZIn && srcReg) {
      const aLabel = state.muxA === "CONST_1" ? "1" : "Y";
      const opMap = { ADD: `${aLabel} + ${srcReg}`, SUB: `${aLabel} - ${srcReg}`, AND: `${aLabel} & ${srcReg}`, OR: `${aLabel} | ${srcReg}`, PASS: srcReg };
      rtlParts.push(`Z \u2190 ${opMap[state.aluOp]}`);
    }
    if (state.memRead) rtlParts.push("MDR \u2190 Mem[MAR]");
    if (state.memWrite) rtlParts.push("Mem[MAR] \u2190 MDR");

    return { valid: errors.length === 0, idle: false, errors, rtl: rtlParts.join("; ") };
  }

  function sameSet(arr, setObj) {
    return arr.length === setObj.size && arr.every((x) => setObj.has(x));
  }

  function explainCurrentStep() {
    const sc = EXERCISES[state.mode];
    if (sc && sc.steps.length > 0) {
      const matched = sc.steps.find((st) =>
        sameSet(st.out, state.activeOut) &&
        sameSet(st.in, state.activeIn) &&
        st.alu === state.aluOp &&
        st.muxA === state.muxA &&
        st.memRead === state.memRead &&
        st.memWrite === state.memWrite
      );
      if (matched) return { what: matched.what, why: matched.why };
    }

    const outs = [...state.activeOut];
    const srcReg = outs.length === 1 ? outs[0].replace("_out", "") : null;
    const busIns = [...state.activeIn].filter((s) => s !== "Z_in").map((s) => s.replace("_in", ""));
    const whats = [];
    const whys = [];

    if (srcReg && busIns.length > 0) {
      whats.push(`Sends ${srcReg} (${state.regs[srcReg]}) across the bus into ${busIns.join(", ")}.`);
      if (busIns.includes("MAR")) whys.push("MAR sets the memory address slot needed before any memory Read or Write.");
      else if (busIns.includes("Y")) whys.push("Parking this first number in Y frees the single bus for the second ALU operand.");
      else if (busIns.includes("IR")) whys.push("IR stores the fetched instruction so the CPU can decode it next.");
      else if (busIns.includes("MDR")) whys.push("MDR stages the data value before writing it out to Main Memory.");
      else whys.push("On a single bus, opening one *_out and one *_in transfers data cleanly in one cycle.");
    }
    if (state.aluOp !== "NONE" && state.activeIn.has("Z_in") && srcReg) {
      const aLabel = state.muxA === "CONST_1" ? "+1" : "Y";
      whats.push(`Computes ALU ${state.aluOp} using ${aLabel} and ${srcReg}, saving the result in Z.`);
      whys.push(state.muxA === "CONST_1" ? "Using Mux A (+1) increments the value directly without needing Y." : "Z latches the ALU output safely so it won't corrupt the busy bus.");
    }
    if (state.memRead) {
      whats.push(`Reads Mem[${state.regs.MAR}] into MDR.`);
      whys.push("Memory sits outside the CPU, so data arrives in the MDR mailbox before entering the internal bus.");
    }
    if (state.memWrite) {
      whats.push(`Writes MDR (${state.regs.MDR}) into Mem[${state.regs.MAR}].`);
      whys.push("With address in MAR and data in MDR, Main Memory stores the value.");
    }
    return {
      what: whats.join(" ") || "Custom micro-operation.",
      why: whys.join(" ") || "Performs one synchronized register or memory action on the clock edge."
    };
  }

  // ==================== EXECUTION ====================
  function executeStep() {
    const check = analyzeSignals();
    if (check.idle) {
      setAlert("warn", "Toggle at least one control signal before clicking Execute Step.");
      return false;
    }
    if (!check.valid) {
      setAlert("error", check.errors[0]);
      appendLog(`BLOCKED: ${check.errors[0]}`, "Signals violated single-bus hardware rules, so no registers changed.", true);
      renderSvg(check);
      return false;
    }

    state.history.push({
      regs: { ...state.regs },
      mem: [...state.mem],
      stepCount: state.stepCount,
      lastBusVal: state.lastBusVal,
      lastChangedRegs: new Set(state.lastChangedRegs),
      lastChangedMem: new Set(state.lastChangedMem),
      lastExecutedInfo: state.lastExecutedInfo
    });

    const prevRegs = { ...state.regs };
    const prevMem = [...state.mem];
    const nextRegs = { ...state.regs };
    const nextMem = [...state.mem];
    const changedRegs = new Set();
    const changedMem = new Set();

    const outs = [...state.activeOut];
    const srcReg = outs.length === 1 ? outs[0].replace("_out", "") : null;
    const busVal = srcReg ? prevRegs[srcReg] : null;

    if (busVal !== null) {
      for (const sig of state.activeIn) {
        if (sig === "Z_in") continue;
        const dst = sig.replace("_in", "");
        nextRegs[dst] = busVal & 0xFFFF;
        changedRegs.add(dst);
      }
    }

    if (state.aluOp !== "NONE" && state.activeIn.has("Z_in") && busVal !== null) {
      const aVal = state.muxA === "CONST_1" ? 1 : prevRegs.Y;
      let res = 0;
      if (state.aluOp === "ADD") res = (aVal + busVal) & 0xFFFF;
      else if (state.aluOp === "SUB") res = (aVal - busVal) & 0xFFFF;
      else if (state.aluOp === "AND") res = (aVal & busVal) & 0xFFFF;
      else if (state.aluOp === "OR") res = (aVal | busVal) & 0xFFFF;
      else if (state.aluOp === "PASS") res = busVal & 0xFFFF;
      nextRegs.Z = res;
      changedRegs.add("Z");
    }

    if (state.memRead) {
      nextRegs.MDR = prevMem[prevRegs.MAR] & 0xFFFF;
      changedRegs.add("MDR");
    }
    if (state.memWrite) {
      nextMem[prevRegs.MAR] = prevRegs.MDR & 0xFFFF;
      changedMem.add(prevRegs.MAR);
    }

    const info = explainCurrentStep();
    state.stepCount += 1;
    state.regs = nextRegs;
    state.mem = nextMem;
    state.lastBusVal = busVal;
    state.lastChangedRegs = changedRegs;
    state.lastChangedMem = changedMem;
    state.lastExecutedInfo = { step: `T${state.stepCount}`, rtl: check.rtl, what: info.what, why: info.why };

    appendLog(`T${state.stepCount}: ${check.rtl}`, `${info.what} — Why: ${info.why}`, false);
    animatePacket(srcReg, [...state.activeIn].map((s) => s.replace("_in", "")), busVal, state.memRead, state.memWrite);

    clearSignals(false);
    renderAll();
    setAlert("ok", `Executed T${state.stepCount}: ${check.rtl}`);
    return true;
  }

  // ==================== BUS PACKET ANIMATION ====================
  let animRafId = null;
  let animHideTimer = null;

  function stopAnimations() {
    if (animRafId !== null) { cancelAnimationFrame(animRafId); animRafId = null; }
    if (animHideTimer !== null) { clearTimeout(animHideTimer); animHideTimer = null; }
    const packet = document.getElementById("bus-packet");
    if (packet) packet.classList.add("hidden");
  }

  function animatePacket(srcReg, dstRegs, busVal, memRead, memWrite) {
    stopAnimations();
    const packet = document.getElementById("bus-packet");
    const packetText = document.getElementById("bus-packet-text");

    let startPt = null;
    let endPt = null;
    let label = "";

    if (srcReg && dstRegs.length > 0 && busVal !== null) {
      startPt = NODE_POS[srcReg];
      endPt = dstRegs[0] === "Z" ? NODE_POS.ALU : NODE_POS[dstRegs[0]];
      label = String(busVal);
    } else if (memRead) {
      startPt = NODE_POS.MEM;
      endPt = NODE_POS.MDR;
      label = String(state.regs.MDR);
    } else if (memWrite) {
      startPt = NODE_POS.MDR;
      endPt = NODE_POS.MEM;
      label = String(state.regs.MDR);
    }

    if (!startPt || !endPt) return;
    packetText.textContent = label;
    packet.classList.remove("hidden");

    const waypoints = (srcReg && dstRegs.length > 0)
      ? [
          { x: startPt.x, y: startPt.busY },
          { x: 420, y: startPt.busY },
          { x: 420, y: endPt.busY },
          { x: endPt.x, y: endPt.busY }
        ]
      : [{ x: startPt.x, y: startPt.y }, { x: endPt.x, y: endPt.y }];

    const duration = Math.round(520 / state.speed);
    const startTime = performance.now();

    function frame(now) {
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));
      const segs = waypoints.length - 1;
      const scaled = t * segs;
      const idx = Math.max(0, Math.min(segs - 1, Math.floor(scaled)));
      const localT = scaled - idx;
      const p0 = waypoints[idx];
      const p1 = waypoints[idx + 1];
      const x = p0.x + (p1.x - p0.x) * localT;
      const y = p0.y + (p1.y - p0.y) * localT;
      packet.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);

      if (t < 1) {
        animRafId = requestAnimationFrame(frame);
      } else {
        animRafId = null;
        animHideTimer = setTimeout(() => {
          packet.classList.add("hidden");
          animHideTimer = null;
        }, Math.round(220 / state.speed));
      }
    }
    animRafId = requestAnimationFrame(frame);
  }

  // ==================== RENDERING ====================
  function setAlert(type, msg) {
    alertBox.className = `alert-box ${type}`;
    alertBox.textContent = msg;
  }

  function appendLog(headline, whyText, isErr) {
    if (logList.children.length === 1 && logList.children[0].textContent.startsWith("Simulator ready")) {
      logList.innerHTML = "";
    }
    const div = document.createElement("div");
    div.className = `log-entry${isErr ? " err" : ""}`;
    div.innerHTML = `<strong>${headline}</strong><div class="log-why">${whyText}</div>`;
    logList.prepend(div);
  }

  function renderSvg(check) {
    const isFree = state.mode === "free";
    REG_NAMES.forEach((r) => {
      const node = document.getElementById(`node-${r}`);
      if (!node) return;
      node.classList.remove("state-out", "state-in", "state-both", "state-err");
      node.classList.toggle("editable", isFree);
      const valEl = document.getElementById(`val-${r}`);
      if (valEl) valEl.textContent = fmtVal(state.regs[r]);
    });

    document.querySelectorAll("#datapath-svg .wire").forEach((w) => {
      w.classList.remove("wire-out", "wire-in", "wire-alu", "wire-err");
      w.setAttribute("marker-end", "url(#arrow-neutral)");
    });
    document.querySelectorAll("#datapath-svg .ctrl-tag").forEach((t) => {
      t.classList.remove("tag-out", "tag-in", "tag-err");
    });

    const busSpine = document.getElementById("bus-spine");
    busSpine.classList.remove("active-bus", "conflict-bus");
    if (state.activeOut.size > 1) busSpine.classList.add("conflict-bus");
    else if (state.activeOut.size === 1 && (!check || check.valid)) busSpine.classList.add("active-bus");

    for (const sig of state.activeOut) {
      const reg = sig.replace("_out", "");
      const node = document.getElementById(`node-${reg}`);
      const wire = document.getElementById(`wire-${reg}-out`);
      const tag = document.getElementById(`tag-${sig}`);
      const err = state.activeOut.size > 1 || (sig === "MDR_out" && state.memRead) || (sig === "Z_out" && state.activeIn.has("Z_in"));
      if (node) node.classList.add(err ? "state-err" : "state-out");
      if (wire) {
        wire.classList.add(err ? "wire-err" : "wire-out");
        wire.setAttribute("marker-end", err ? "url(#arrow-err)" : "url(#arrow-out)");
      }
      if (tag) tag.classList.add(err ? "tag-err" : "tag-out");
    }

    for (const sig of state.activeIn) {
      const reg = sig.replace("_in", "");
      const node = document.getElementById(`node-${reg}`);
      const wire = sig === "Z_in" ? document.getElementById("wire-ALU-Z") : document.getElementById(`wire-${reg}-in`);
      const tag = document.getElementById(`tag-${sig}`);
      const err = (sig !== "Z_in" && state.activeOut.size === 0) ||
                  (sig === "MDR_in" && (state.memRead || state.memWrite)) ||
                  (sig === "Z_in" && (state.aluOp === "NONE" || state.activeOut.has("Z_out")));
      if (node) {
        if (err) node.classList.add("state-err");
        else if (node.classList.contains("state-out")) node.classList.add("state-both");
        else node.classList.add("state-in");
      }
      if (wire) {
        wire.classList.add(err ? "wire-err" : (sig === "Z_in" ? "wire-alu" : "wire-in"));
        wire.setAttribute("marker-end", err ? "url(#arrow-err)" : (sig === "Z_in" ? "url(#arrow-alu)" : "url(#arrow-in)"));
      }
      if (tag) tag.classList.add(err ? "tag-err" : "tag-in");
    }

    const aluNode = document.getElementById("node-ALU");
    aluNode.classList.remove("alu-active", "alu-err");
    document.getElementById("val-ALU-OP").textContent = state.aluOp;
    document.getElementById("val-MUX").textContent = state.muxA === "CONST_1" ? "Sel: +1" : "Sel: Y";
    if (state.aluOp !== "NONE") {
      const aluErr = !state.activeIn.has("Z_in") || state.activeOut.size === 0;
      aluNode.classList.add(aluErr ? "alu-err" : "alu-active");
      const srcMux = state.muxA === "CONST_1" ? document.getElementById("wire-CONST-MUX") : document.getElementById("wire-Y-MUX");
      [document.getElementById("wire-BUS-ALU"), document.getElementById("wire-MUX-ALU"), srcMux].forEach((w) => {
        w.classList.add(aluErr ? "wire-err" : "wire-alu");
        w.setAttribute("marker-end", aluErr ? "url(#arrow-err)" : "url(#arrow-alu)");
      });
    }

    const memNode = document.getElementById("node-MEM");
    memNode.classList.remove("mem-active", "mem-err");
    document.getElementById("wire-MAR-MEM").classList.remove("mem-wire-active");
    document.getElementById("wire-MEM-MDR").classList.remove("mem-wire-active");
    const memStatusEl = document.getElementById("mem-status-svg");

    if (state.memRead && state.memWrite) {
      memNode.classList.add("mem-err");
      memStatusEl.textContent = "CONFLICT!";
    } else if (state.memRead || state.memWrite) {
      memNode.classList.add("mem-active");
      memStatusEl.textContent = state.memRead ? "READING" : "WRITING";
      document.getElementById("wire-MAR-MEM").classList.add("mem-wire-active");
      document.getElementById("wire-MEM-MDR").classList.add("mem-wire-active");
    } else {
      memStatusEl.textContent = "IDLE";
    }

    document.getElementById("mem-addr-svg").textContent = `MAR: ${state.regs.MAR}`;
    document.getElementById("mem-data-svg").textContent = state.regs.MAR < state.mem.length ? `M[MAR]: ${state.mem[state.regs.MAR]}` : "M[MAR]: OOB";
    document.getElementById("val-BUS").textContent = `Bus: ${state.lastBusVal !== null ? fmtVal(state.lastBusVal) : "IDLE"}`;
    document.getElementById("val-STEP-SVG").textContent = `Step T${state.stepCount}`;
  }

  function renderControls(check) {
    document.querySelectorAll(".sig-btn").forEach((btn) => {
      const sig = btn.dataset.sig;
      btn.classList.remove("active-out", "active-in", "active-mem", "active-err");
      if (sig.endsWith("_out") && state.activeOut.has(sig)) {
        const err = state.activeOut.size > 1 || (sig === "MDR_out" && state.memRead) || (sig === "Z_out" && state.activeIn.has("Z_in"));
        btn.classList.add(err ? "active-err" : "active-out");
      } else if (sig.endsWith("_in") && state.activeIn.has(sig)) {
        const err = (sig !== "Z_in" && state.activeOut.size === 0) ||
                    (sig === "MDR_in" && (state.memRead || state.memWrite)) ||
                    (sig === "Z_in" && (state.aluOp === "NONE" || state.activeOut.has("Z_out")));
        btn.classList.add(err ? "active-err" : "active-in");
      } else if (sig === "MEM_READ" && state.memRead) {
        const err = state.memWrite || state.activeIn.has("MDR_in") || state.activeOut.has("MDR_out");
        btn.classList.add(err ? "active-err" : "active-mem");
      } else if (sig === "MEM_WRITE" && state.memWrite) {
        const err = state.memRead || state.activeIn.has("MDR_in");
        btn.classList.add(err ? "active-err" : "active-mem");
      }
    });
  }

  function renderMemoryTable() {
    const isFree = state.mode === "free";
    editNote.textContent = isFree ? "Click any memory cell or register box to edit" : "Switch to Free Mode to edit values";
    memTbody.innerHTML = state.mem.map((val, idx) => {
      const u = (val & 0xFFFF) >>> 0;
      const cls = state.lastChangedMem.has(idx) ? "row-changed" : "";
      const editCls = isFree ? "editable-cell" : "";
      return `<tr class="${cls}">
        <td>${idx}</td>
        <td class="${editCls}" data-mem-idx="${idx}">${u}</td>
        <td class="${editCls}" data-mem-idx="${idx}">${hex8(u)}</td>
      </tr>`;
    }).join("");

    if (isFree) {
      memTbody.querySelectorAll("[data-mem-idx]").forEach((cell) => {
        cell.addEventListener("click", () => {
          const idx = Number(cell.dataset.memIdx);
          const raw = prompt(`Enter decimal (or 0x hex) value for Mem[${idx}]:`, String(state.mem[idx]));
          if (raw === null) return;
          const num = raw.trim().toLowerCase().startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
          if (!Number.isNaN(num)) {
            state.mem[idx] = num & 0xFFFF;
            renderAll();
          }
        });
      });
    }
  }

  function renderBannerAndExplainer(check) {
    const sc = EXERCISES[state.mode];
    goalTitle.textContent = sc.title + " — ";
    goalDesc.textContent = sc.desc;
    nextStepLabel.textContent = `Step T${state.stepCount + 1}`;
    undoBtn.disabled = state.history.length === 0;
    autoRunBtn.disabled = sc.steps.length === 0;

    const done = sc.checkGoal ? sc.checkGoal(state) : false;
    exerciseBanner.classList.toggle("completed", done);
    if (!sc.checkGoal) {
      goalStatus.textContent = `Step T${state.stepCount} \u2022 Free Mode`;
    } else if (done) {
      goalStatus.textContent = `Goal Achieved in ${state.stepCount} step${state.stepCount === 1 ? "" : "s"}!`;
    } else {
      goalStatus.textContent = `Step T${state.stepCount} \u2022 In Progress`;
    }

    if (!check.idle && !check.valid) {
      stepExplainerBody.innerHTML = `<p><strong>Illegal combination:</strong> ${check.errors[0]}</p><p><strong>Why blocked:</strong> Real hardware would short-circuit or read garbage data here.</p>`;
      return;
    }

    if (!check.idle && check.valid) {
      const info = explainCurrentStep();
      stepExplainerBody.innerHTML = `<p><strong>What this step will do:</strong> ${info.what}</p><p><strong>Why it is used:</strong> ${info.why}</p>`;
      return;
    }

    if (done) {
      const lastTxt = state.lastExecutedInfo ? `<p><strong>Last step (${state.lastExecutedInfo.step}):</strong> ${state.lastExecutedInfo.what}</p>` : "";
      stepExplainerBody.innerHTML = `${lastTxt}<p><strong>Goal complete!</strong> Every step has been recorded in the Movement Log below.</p>`;
      return;
    }

    if (state.lastExecutedInfo) {
      const nextStep = sc.steps[state.stepCount];
      const nextHint = nextStep ? `<p><strong>Up next (Step ${state.stepCount + 1} of ${sc.steps.length}):</strong> ${nextStep.why}</p>` : "";
      stepExplainerBody.innerHTML = `<p><strong>Just ran (${state.lastExecutedInfo.step}):</strong> ${state.lastExecutedInfo.what}</p><p><strong>Why it mattered:</strong> ${state.lastExecutedInfo.why}</p>${nextHint}`;
      return;
    }

    if (sc.steps.length > 0) {
      stepExplainerBody.innerHTML = `<p><strong>Goal (${sc.steps.length} steps):</strong> ${sc.desc}</p><p><strong>Why Step 1 is needed:</strong> ${sc.steps[0].why}</p>`;
    } else {
      stepExplainerBody.innerHTML = `<p><strong>Free Mode:</strong> Click any register box or memory cell to change values, then toggle signals to see what happens and why.</p>`;
    }
  }

  function renderAll() {
    const check = analyzeSignals();
    renderControls(check);
    renderSvg(check);
    renderMemoryTable();
    renderBannerAndExplainer(check);

    if (check.idle) {
      if (state.stepCount === 0 || alertBox.classList.contains("error") || alertBox.classList.contains("warn")) {
        setAlert("idle", `Toggle control signals below to compose Step T${state.stepCount + 1}.`);
      }
    } else if (!check.valid) {
      setAlert("error", check.errors[0]);
    } else {
      setAlert("ok", `Ready: ${check.rtl}`);
    }
  }

  // ==================== CONTROLS & MODES ====================
  function clearSignals(shouldRender = true) {
    state.activeOut.clear();
    state.activeIn.clear();
    state.memRead = false;
    state.memWrite = false;
    state.aluOp = "NONE";
    state.muxA = "Y";
    aluOpSelect.value = "NONE";
    muxASelect.value = "Y";
    if (shouldRender) renderAll();
  }

  function stopAutoRun() {
    if (state.autoRunTimer) {
      clearTimeout(state.autoRunTimer);
      state.autoRunTimer = null;
    }
    stopAnimations();
  }

  function loadExercise(key) {
    stopAutoRun();
    state.mode = key;
    exerciseSelect.value = key;
    const sc = EXERCISES[key];
    state.regs = { ...sc.regs };
    state.mem = [...sc.mem];
    state.stepCount = 0;
    state.lastBusVal = null;
    state.lastChangedRegs.clear();
    state.lastChangedMem.clear();
    state.history = [];
    state.lastExecutedInfo = null;
    goalHint.hidden = true;
    goalHint.textContent = sc.hint;
    hintBtn.textContent = "Hint";
    logList.innerHTML = `<div class="log-entry">Simulator ready. Toggle control signals and click <strong>Execute Step</strong>, or click <strong>Auto-Run</strong>.</div>`;
    clearSignals(false);
    renderAll();
  }

  function runAuto() {
    const sc = EXERCISES[state.mode];
    if (!sc || sc.steps.length === 0) return;
    loadExercise(state.mode);
    let idx = 0;

    function stepNext() {
      if (idx >= sc.steps.length) {
        state.autoRunTimer = null;
        return;
      }
      const spec = sc.steps[idx];
      clearSignals(false);
      spec.out.forEach((s) => state.activeOut.add(s));
      spec.in.forEach((s) => state.activeIn.add(s));
      state.aluOp = spec.alu;
      state.muxA = spec.muxA;
      state.memRead = spec.memRead;
      state.memWrite = spec.memWrite;
      aluOpSelect.value = spec.alu;
      muxASelect.value = spec.muxA;
      renderAll();

      state.autoRunTimer = setTimeout(() => {
        executeStep();
        idx += 1;
        state.autoRunTimer = setTimeout(stepNext, Math.round(750 / state.speed));
      }, Math.round(500 / state.speed));
    }

    stepNext();
  }

  // ==================== EVENT LISTENERS ====================
  document.querySelectorAll(".sig-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopAutoRun();
      const sig = btn.dataset.sig;
      if (sig.endsWith("_out")) state.activeOut.has(sig) ? state.activeOut.delete(sig) : state.activeOut.add(sig);
      else if (sig.endsWith("_in")) state.activeIn.has(sig) ? state.activeIn.delete(sig) : state.activeIn.add(sig);
      else if (sig === "MEM_READ") state.memRead = !state.memRead;
      else if (sig === "MEM_WRITE") state.memWrite = !state.memWrite;
      renderAll();
    });
  });

  REG_NAMES.forEach((r) => {
    const node = document.getElementById(`node-${r}`);
    if (!node) return;
    node.addEventListener("click", () => {
      if (state.mode !== "free") return;
      const raw = prompt(`Enter new decimal (or 0x hex) value for ${r}:`, String(state.regs[r]));
      if (raw === null) return;
      const num = raw.trim().toLowerCase().startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
      if (!Number.isNaN(num)) {
        state.regs[r] = num & 0xFFFF;
        renderAll();
      }
    });
  });

  aluOpSelect.addEventListener("change", () => { stopAutoRun(); state.aluOp = aluOpSelect.value; renderAll(); });
  muxASelect.addEventListener("change", () => { stopAutoRun(); state.muxA = muxASelect.value; renderAll(); });
  speedSelect.addEventListener("change", () => { state.speed = parseFloat(speedSelect.value) || 1; });
  execBtn.addEventListener("click", () => { stopAutoRun(); executeStep(); });
  clearSigBtn.addEventListener("click", () => { stopAutoRun(); clearSignals(true); });
  resetBtn.addEventListener("click", () => loadExercise(state.mode));
  exerciseSelect.addEventListener("change", () => loadExercise(exerciseSelect.value));
  autoRunBtn.addEventListener("click", runAuto);

  hintBtn.addEventListener("click", () => {
    goalHint.hidden = !goalHint.hidden;
    hintBtn.textContent = goalHint.hidden ? "Hint" : "Hide Hint";
  });

  undoBtn.addEventListener("click", () => {
    stopAutoRun();
    if (state.history.length === 0) return;
    const prev = state.history.pop();
    state.regs = prev.regs;
    state.mem = prev.mem;
    state.stepCount = prev.stepCount;
    state.lastBusVal = prev.lastBusVal;
    state.lastChangedRegs = prev.lastChangedRegs;
    state.lastChangedMem = prev.lastChangedMem;
    state.lastExecutedInfo = prev.lastExecutedInfo;
    if (logList.firstChild) logList.removeChild(logList.firstChild);
    clearSignals(false);
    renderAll();
  });

  loadExercise("ex1");
})();
