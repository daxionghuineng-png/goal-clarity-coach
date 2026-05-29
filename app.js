const steps = [
  "把脑子里的事倒出来",
  "区分真想做和担心顾虑",
  "找到真正想做的事",
  "看清现在在哪里",
  "检查行动是否靠近目标",
  "选择适合目标的自己",
  "拆出最小下一步",
  "卡住时的应急动作",
  "完成报告"
];

const state = {
  phase: "dump",
  dumpItems: [],
  labelIndex: 0,
  labels: [],
  trueAnswers: [],
  locationAnswers: [],
  actionList: [],
  identityAnswers: [],
  smallStep: "",
  emergencyActions: [],
  report: ""
};

const messages = document.getElementById("messages");
const form = document.getElementById("inputForm");
const input = document.getElementById("userInput");
const stepName = document.getElementById("stepName");
const progressBar = document.getElementById("progressBar");
const restartButton = document.getElementById("restartButton");
const copyReportButton = document.getElementById("copyReportButton");

function addMessage(role, text, className = "") {
  const el = document.createElement("div");
  el.className = `message ${role} ${className}`.trim();
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

function setStep(index) {
  stepName.textContent = steps[index] || "目标梳理";
  progressBar.style.width = `${Math.min(100, Math.round((index / (steps.length - 1)) * 100))}%`;
}

function splitItems(text) {
  return text
    .split(/[。！？!?；;\n]/)
    .map(x => x.trim())
    .filter(Boolean)
    .flatMap(x => x.split(/(?:还有|另外|然后|再就是|以及)/).map(y => y.trim()).filter(Boolean));
}

function renderItems(items) {
  return items.map((item, i) => `${i + 1}. ${item}`).join("\n");
}

function finishDump() {
  state.phase = "label";
  state.labelIndex = 0;
  setStep(1);
  addMessage("coach", `好，先看见这些：\n\n${renderItems(state.dumpItems)}\n\n接下来我们一条一条分辨：这是你真正想做的事，还是一个担心和顾虑。\n\n第 1 条：${state.dumpItems[0]}\n这更像哪一类？`);
  renderLabelButtons();
}

function renderLabelButtons() {
  const row = document.createElement("div");
  row.className = "tag-row";
  [
    ["worry", "担心和顾虑"],
    ["true", "真正想做"],
    ["unknown", "暂时不确定"]
  ].forEach(([value, label]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.addEventListener("click", () => handleLabel(value, label));
    row.appendChild(btn);
  });
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}

function handleLabel(value, label) {
  const current = state.dumpItems[state.labelIndex];
  state.labels.push({ item: current, label: value, labelText: label });
  addMessage("user", `${current} → ${label}`);
  state.labelIndex += 1;

  if (state.labelIndex < state.dumpItems.length) {
    addMessage("coach", `第 ${state.labelIndex + 1} 条：${state.dumpItems[state.labelIndex]}\n这更像哪一类？`);
    renderLabelButtons();
    return;
  }

  const worryCount = state.labels.filter(x => x.label === "worry").length;
  const trueCount = state.labels.filter(x => x.label === "true").length;
  const unknownCount = state.labels.filter(x => x.label === "unknown").length;
  state.phase = "true-q1";
  setStep(2);
  addMessage("coach", `这一轮先分清了：\n担心和顾虑：${worryCount} 条\n真正想做：${trueCount} 条\n暂时不确定：${unknownCount} 条\n\n很多时候不是你没有目标，而是担心和顾虑在抢注意力。\n\n现在问第一个问题：如果没有任何人评判你，你最想创造什么？`);
}

function nextTrueQuestion(text) {
  state.trueAnswers.push(text);
  const prompts = [
    "你希望什么事情因为你变得更好？",
    "这件事里，最让你愿意投入的核心是什么？",
    "如果只能做一件事，你会选哪一件？"
  ];
  if (state.trueAnswers.length <= prompts.length) {
    state.phase = `true-q${state.trueAnswers.length + 1}`;
    addMessage("coach", prompts[state.trueAnswers.length - 1]);
    return;
  }

  state.phase = "confirm-true";
  const candidate = state.trueAnswers[3] || state.trueAnswers[0];
  addMessage("coach", `我先帮你提炼一句：\n\n你真正想做的是：${candidate}\n\n这句话准吗？如果不准，请直接改成你自己的话。`);
}

function handleConfirmTrue(text) {
  state.trueGoal = /准|可以|对|是|没错/.test(text) ? (state.trueAnswers[3] || state.trueAnswers[0]) : text;
  state.phase = "location-ability";
  setStep(3);
  addMessage("coach", `收到。\n\n现在看清你在哪里。围绕「${state.trueGoal}」，你已经有什么能力？`);
}

function nextLocationQuestion(text) {
  state.locationAnswers.push(text);
  if (state.locationAnswers.length === 1) {
    state.phase = "location-resource";
    addMessage("coach", "你已经有什么资源？人、钱、工具、关系、产品、用户、经验，都算。");
    return;
  }
  if (state.locationAnswers.length === 2) {
    state.phase = "location-state";
    addMessage("coach", "你现在更像处在哪个状态？\n\n1. 卡住了：脑子一直盯着困难，没信心\n2. 散了：提不起劲，方向感弱\n3. 想变好：还没行动，但内心想往前\n4. 开始认真了：注意力开始回到目标\n5. 正在推进：已经有实际行动\n6. 完全对齐：行动、目标、价值感都在同一个方向上");
    return;
  }

  state.phase = "actions";
  setStep(4);
  addMessage("coach", `你的目标线先记成：\n\n你现在在：${state.locationAnswers[2]}\n你要去到：${state.trueGoal}\n\n之后判断每个行动，只问一句：这件事是在带你靠近目标，还是让你继续卡住？\n\n现在请列出你每天或每周主要在做的事，5-8 件。`);
}

function handleActions(text) {
  state.actionList = splitItems(text);
  const effective = state.actionList.filter((_, i) => i % 2 === 0);
  const draining = state.actionList.filter((_, i) => i % 2 === 1);
  state.effectiveActions = effective.length ? effective : state.actionList.slice(0, 1);
  state.drainingActions = draining;
  state.phase = "identity-current";
  setStep(5);
  addMessage("coach", `先粗略看一下：\n\n可能靠近目标或恢复能量的行动：\n${renderItems(state.effectiveActions)}\n\n可能消耗你的行动/卡点：\n${state.drainingActions.length ? renderItems(state.drainingActions) : "暂时不明显"}\n\n接下来看看你现在用的身份合不合适。\n\n你现在觉得自己是什么样的人？`);
}

function nextIdentityQuestion(text) {
  state.identityAnswers.push(text);
  if (state.identityAnswers.length === 1) {
    state.phase = "identity-needed";
    addMessage("coach", "要做到这个目标，你需要成为什么样的人？");
    return;
  }
  if (state.identityAnswers.length === 2) {
    state.phase = "identity-help";
    addMessage("coach", "现在这个身份，是在帮你，还是在拖住你？");
    return;
  }

  const worries = state.labels.filter(x => x.label === "worry").slice(0, 3).map(x => x.item);
  state.phase = "identity-choice";
  addMessage("coach", `我照见一下，不下结论：\n\n你内心有「${state.identityAnswers[0]}」的部分。\n但从刚才这些担心看：${worries.join("；") || "担心不明显"}。\n现在真正上场运行的，可能更像是「${state.identityAnswers[2]}」。\n\n为了这个目标，你现在选择成为什么样的人？`);
}

function handleIdentityChoice(text) {
  state.chosenIdentity = text;
  state.phase = "small-step";
  setStep(6);
  addMessage("coach", `好。\n\n在这些靠近目标的行动里，哪一件事最不内耗，最像「我就是在做事」？\n\n${renderItems(state.effectiveActions)}`);
}

function handleSmallStep(text) {
  state.smallStep = text;
  state.phase = "emergency";
  setStep(7);
  addMessage("coach", "把它拆成今天或明天能做、做错损失很小的一步。你具体会做什么？");
}

function handleEmergencySeed(text) {
  state.smallStep = text || state.smallStep;
  state.phase = "emergency-list";
  setStep(7);
  addMessage("coach", "最后准备卡住时的应急动作。请列 5 个很小的动作：当你又开始怀疑、害怕、没信心时，可以从里面选一个做。");
}

function buildReport() {
  const worries = state.labels.filter(x => x.label === "worry").map(x => x.item);
  state.report = [
    "目标梳理报告",
    "",
    "1. 你脑子里的主要担心和顾虑：",
    worries.length ? renderItems(worries) : "暂时不明显",
    "",
    "2. 你真正想做的事：",
    state.trueGoal,
    "",
    "3. 你现在的位置：",
    state.locationAnswers[2] || "",
    "",
    "4. 你要去的位置：",
    state.trueGoal,
    "",
    "5. 现在靠近目标的行动：",
    renderItems(state.effectiveActions || []),
    "",
    "6. 现在最消耗你的行动/卡点：",
    state.drainingActions?.length ? renderItems(state.drainingActions) : "暂时不明显",
    "",
    "7. 为了目标，你选择成为的人：",
    state.chosenIdentity,
    "",
    "8. 最小下一步：",
    state.smallStep,
    "",
    "9. 卡住时的5个应急动作：",
    renderItems(state.emergencyActions)
  ].join("\n");
  return state.report;
}

function handleEmergencyList(text) {
  state.emergencyActions = splitItems(text).slice(0, 5);
  if (state.emergencyActions.length < 5) {
    state.emergencyActions = [
      ...state.emergencyActions,
      "写下当前最小下一步",
      "联系一个能反馈的人",
      "做一次10分钟测试",
      "整理一个案例",
      "暂停内耗，先完成一个小动作"
    ].slice(0, 5);
  }
  state.phase = "done";
  setStep(8);
  const report = buildReport();
  addMessage("coach", report, "report");
  copyReportButton.disabled = false;
}

function handleUser(text) {
  if (state.phase === "dump") {
    if (/没有了|差不多|就这些|倒完了|完了/.test(text)) {
      if (!state.dumpItems.length) {
        addMessage("coach", "先不用急着结束。至少先说一件正在脑子里转的事。");
        return;
      }
      finishDump();
      return;
    }
    const items = splitItems(text);
    state.dumpItems.push(...items);
    addMessage("coach", `我先拆成这些：\n\n${renderItems(items)}\n\n还有吗？`);
    return;
  }
  if (state.phase.startsWith("true-q")) return nextTrueQuestion(text);
  if (state.phase === "confirm-true") return handleConfirmTrue(text);
  if (state.phase.startsWith("location-")) return nextLocationQuestion(text);
  if (state.phase === "actions") return handleActions(text);
  if (state.phase.startsWith("identity-") && state.phase !== "identity-choice") return nextIdentityQuestion(text);
  if (state.phase === "identity-choice") return handleIdentityChoice(text);
  if (state.phase === "small-step") return handleSmallStep(text);
  if (state.phase === "emergency") return handleEmergencySeed(text);
  if (state.phase === "emergency-list") return handleEmergencyList(text);
  if (state.phase === "done") {
    addMessage("coach", "这一轮已经完成。你可以复制报告，或点「重新开始」再跑一轮。");
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  addMessage("user", text);
  input.value = "";
  handleUser(text);
});

restartButton.addEventListener("click", () => {
  Object.assign(state, {
    phase: "dump",
    dumpItems: [],
    labelIndex: 0,
    labels: [],
    trueAnswers: [],
    locationAnswers: [],
    actionList: [],
    identityAnswers: [],
    smallStep: "",
    emergencyActions: [],
    report: ""
  });
  messages.innerHTML = "";
  copyReportButton.disabled = true;
  start();
});

copyReportButton.addEventListener("click", async () => {
  if (!state.report) return;
  await navigator.clipboard.writeText(state.report);
  copyReportButton.textContent = "已复制";
  setTimeout(() => copyReportButton.textContent = "复制报告", 1500);
});

function start() {
  setStep(0);
  addMessage("coach", "我们先不急着定目标。很多时候不是你没有目标，而是脑子里有太多担心和顾虑，把真正想做的事盖住了。\n\n现在把你脑子里所有在转的事情倒出来：担心的、纠结的、想做的、怕做错的、被催的、惦记的，都可以。你说一段，我帮你拆成条目。");
}

start();
