"use strict";

const state = {
  data: null,
  topic: "SNS·인스타 성장",
  region: "domestic",
  contentOnly: false,
  detailId: null,
  picked: new Set(),
};

const ALIASES = {
  "인스타": "SNS·인스타 성장", "인스타그램": "SNS·인스타 성장", "sns": "SNS·인스타 성장",
  "sns교육": "SNS·인스타 성장", "마케팅": "SNS·인스타 성장", "릴스": "SNS·인스타 성장",
  "브랜딩": "퍼스널브랜딩·1인사업", "퍼스널브랜딩": "퍼스널브랜딩·1인사업",
  "사업": "퍼스널브랜딩·1인사업", "창업": "퍼스널브랜딩·1인사업", "1인사업": "퍼스널브랜딩·1인사업",
  "프리랜서": "퍼스널브랜딩·1인사업",
  "자기계발": "자기계발·동기부여", "몸값": "자기계발·동기부여", "동기부여": "자기계발·동기부여",
  "재테크": "돈·재테크·부업", "부업": "돈·재테크·부업", "돈": "돈·재테크·부업",
  "뷰티": "뷰티·메이크업", "메이크업": "뷰티·메이크업", "패션": "패션·코디", "코디": "패션·코디",
  "운동": "운동·다이어트", "다이어트": "운동·다이어트", "맛집": "음식·맛집·요리", "요리": "음식·맛집·요리",
  "카페": "카페·베이커리·디저트", "베이커리": "카페·베이커리·디저트", "디저트": "카페·베이커리·디저트",
  "연애": "연애·관계", "육아": "육아·엄마", "병원": "병원·피부과", "피부과": "병원·피부과",
  "헤어": "헤어·네일·뷰티샵", "네일": "헤어·네일·뷰티샵", "필라테스": "필라테스·PT·요가",
  "학원": "학원·교육", "법률": "법률·세무·보험", "세무": "법률·세무·보험", "보험": "법률·세무·보험",
  "인테리어": "인테리어·집꾸미기", "집꾸미기": "인테리어·집꾸미기", "쇼핑몰": "쇼핑몰·공동구매",
  "공동구매": "쇼핑몰·공동구매", "정육": "정육·식품판매", "결혼": "결혼·웨딩", "웨딩": "결혼·웨딩",
  "브이로그": "일상·브이로그", "개그": "개그·숏폼연기", "음악": "음악·댄스", "댄스": "음악·댄스",
  "심리": "심리·MBTI", "mbti": "심리·MBTI", "ai": "AI·테크도구", "테크": "AI·테크도구",
  "럭셔리": "럭셔리·명품", "명품": "럭셔리·명품",
};

const $ = (id) => document.getElementById(id);
const fmt = (n) => (n === null || n === undefined ? "확인 불가" : n.toLocaleString("ko-KR"));
const normalize = (s) => (s || "").toLowerCase().replace(/[\s·・]/g, "");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function resolveTopic(input) {
  const q = normalize(input);
  if (!q) return "";
  if (ALIASES[q]) return ALIASES[q];
  const hit = state.data.topics.find((t) => normalize(t) === q || normalize(t).includes(q) || q.includes(normalize(t)));
  return hit || input.trim();
}

function accountsFor(topic, region) {
  return state.data.accounts
    .filter((a) => a.region === region && a.topics.some((t) => normalize(t) === normalize(topic)))
    .sort((a, b) => (b.followers || 0) - (a.followers || 0))
    .slice(0, 50);
}

function sortedContents(account) {
  return [...account.contents].sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
}

function bestViews(account) {
  const vs = account.contents.map((c) => c.views).filter((v) => v !== null && v !== undefined);
  return vs.length ? Math.max(...vs) : null;
}

function contentRow(content, rank, account) {
  return `<a class="content-row" href="${esc(content.url)}" target="_blank" rel="noopener">
    <div class="content-rank">${rank}</div>
    <div>
      <div class="content-title">${esc(content.title)}</div>
      ${account ? `<div class="content-account">${esc(account.name)} · @${esc(account.handle)}</div>` : ""}
      <div class="content-meta">
        <span class="views">조회 ${content.views == null ? "확인 불가" : fmt(content.views) + "회"}</span>
        <span>좋아요 ${fmt(content.likes)}</span>
        <span>댓글 ${fmt(content.comments)}</span>
        <span>원본 열기</span>
      </div>
    </div>
  </a>`;
}

function renderChips() {
  const counts = {};
  state.data.accounts.forEach((a) => a.topics.forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
  const groups = state.data.topicCategories || [{ phase: "주제", topics: state.data.topics }];
  $("presetChips").innerHTML = groups.map((g) => `
    <div class="chip-group">
      <div class="chip-group-label">${esc(g.phase)}</div>
      <div class="chip-row">${g.topics.map((t) =>
        `<button type="button" class="chip${normalize(t) === normalize(state.topic) ? " active" : ""}${counts[t] ? "" : " empty-topic"}" data-topic="${esc(t)}">${esc(t)}${counts[t] ? ` <span class="chip-count">${counts[t]}</span>` : ""}</button>`
      ).join("")}</div>
    </div>`).join("");
  document.querySelectorAll(".chip").forEach((chip) =>
    chip.addEventListener("click", () => { setTopic(chip.dataset.topic); }));
}

function renderMain() {
  const accounts = accountsFor(state.topic, state.region);
  const regionLabel = state.region === "domestic" ? "국내" : "해외";
  const main = $("mainView");
  $("detailView").hidden = true;
  main.hidden = false;

  if (!accounts.length) {
    $("resultSummary").textContent = "";
    if (state.region === "global") {
      main.innerHTML = `<div class="empty"><h2>해외 데이터 수집 중입니다</h2>
        <p>“${esc(state.topic)}” 주제의 해외 거대 계정은 아직 확인된 데이터가 없어 비워 두었습니다. 확인되지 않은 계정을 임의로 채우지 않습니다.</p></div>`;
    } else {
      main.innerHTML = `<div class="empty"><h2>아직 데이터가 없는 주제입니다</h2>
        <p>“${esc(state.topic)}” 주제는 아직 수집되지 않았습니다. 위 프리셋 주제 중에서 골라보시거나, 이 주제를 데이터 수집 요청으로 남겨주세요.</p></div>`;
    }
    return;
  }

  if (state.contentOnly) {
    const all = accounts.flatMap((a) => a.contents.map((c) => ({ content: c, account: a })))
      .sort((x, y) => (y.content.views ?? -1) - (x.content.views ?? -1));
    $("resultSummary").textContent = `${state.topic} · ${regionLabel} 계정 ${accounts.length}곳의 콘텐츠 ${all.length}개, 조회수 높은 순`;
    main.innerHTML = `<div class="content-list">${all.map((x, i) => contentRow(x.content, i + 1, x.account)).join("")}</div>`;
    return;
  }

  $("resultSummary").textContent = `${state.topic} · ${regionLabel} 거대 계정 ${accounts.length}곳, 팔로워 많은 순 (목표 TOP 50)`;
  main.innerHTML = `<div class="account-list">${accounts.map((a, i) => {
    const picked = state.picked.has(a.id);
    const disabled = !picked && state.picked.size >= 5;
    return `<article class="account-card" data-account="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.name)} 콘텐츠 보기">
      <div class="rank${i < 3 ? " top" : ""}">${i + 1}</div>
      <div>
        <div class="account-name">${esc(a.name)}</div>
        <div class="handle">@${esc(a.handle)}</div>
        <div class="account-meta">
          <span>팔로워 <b>${fmt(a.followers)}명</b></span>
          <span>대표 콘텐츠 최고 조회 <b>${bestViews(a) == null ? "확인 불가" : fmt(bestViews(a)) + "회"}</b></span>
          <span>수집 콘텐츠 ${a.contents.length}개</span>
        </div>
        <div class="tags">${a.topics.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      </div>
      <button type="button" class="pick-btn${picked ? " picked" : ""}" data-pick="${esc(a.id)}" ${disabled ? "disabled" : ""}>${picked ? "담김" : "5×5에 담기"}</button>
    </article>`;
  }).join("")}</div>`;

  main.querySelectorAll(".account-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-pick]")) return;
      openDetail(card.dataset.account);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.target.closest("[data-pick]")) openDetail(card.dataset.account);
    });
  });
  main.querySelectorAll("[data-pick]").forEach((btn) =>
    btn.addEventListener("click", () => togglePick(btn.dataset.pick)));
}

function openDetail(id) {
  const account = state.data.accounts.find((a) => a.id === id);
  if (!account) return;
  state.detailId = id;
  const contents = sortedContents(account).slice(0, 30);
  $("mainView").hidden = true;
  const detail = $("detailView");
  detail.hidden = false;
  $("resultSummary").textContent = "";
  detail.innerHTML = `
    <button type="button" class="back-btn" id="backBtn">← 계정 목록으로</button>
    <div class="detail-head">
      <h2>${esc(account.name)}</h2>
      <div class="handle">@${esc(account.handle)} · ${account.region === "domestic" ? "국내" : "해외"}</div>
      <div class="detail-stats">
        <span>팔로워 <b>${fmt(account.followers)}명</b></span>
        <span>주제 <b>${account.topics.map(esc).join(", ")}</b></span>
        <span>콘텐츠 <b>조회수 높은 순 ${contents.length}개</b></span>
      </div>
    </div>
    <div class="content-list">${contents.map((c, i) => contentRow(c, i + 1, null)).join("")}</div>`;
  $("backBtn").addEventListener("click", () => { state.detailId = null; renderMain(); });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function togglePick(id) {
  if (state.picked.has(id)) state.picked.delete(id);
  else if (state.picked.size < 5) state.picked.add(id);
  renderPlanner();
  if (!state.detailId) renderMain();
}

function plannerGroups() {
  return [...state.picked]
    .map((id) => state.data.accounts.find((a) => a.id === id))
    .filter(Boolean)
    .map((account) => ({ account, contents: sortedContents(account).slice(0, 5) }));
}

function renderPlanner() {
  const groups = plannerGroups();
  const total = groups.reduce((n, g) => n + g.contents.length, 0);
  $("plannerCount").textContent = `${groups.length} / 5 계정`;
  $("copyPlanner").disabled = !groups.length;
  $("copyPlanner").textContent = groups.length ? `${total}개 목록 복사하기` : "25개 목록 복사하기";
  $("clearPlanner").disabled = !groups.length;
  if (!groups.length) {
    $("plannerBody").className = "planner-empty";
    $("plannerBody").textContent = "아직 선택한 계정이 없습니다. 계정 카드에서 “5×5에 담기”를 눌러보세요.";
    return;
  }
  $("plannerBody").className = "";
  $("plannerBody").innerHTML = groups.map(({ account, contents }) => `
    <div class="planner-group">
      <h3>${esc(account.name)} <span class="handle">@${esc(account.handle)}</span></h3>
      <ol>${contents.map((c) => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.title)}</a>
        <span class="views">조회 ${c.views == null ? "확인 불가" : fmt(c.views) + "회"}</span></li>`).join("")}</ol>
    </div>`).join("") +
    (total < groups.length * 5
      ? `<p class="data-note">현재 데이터는 계정당 대표 콘텐츠 ${Math.max(...groups.map((g) => g.contents.length))}개까지 수집돼 있어 ${total}개 목록이 만들어졌습니다. 계정당 30개 수집이 끝나면 25개가 채워집니다.</p>`
      : "");
}

async function copyPlanner() {
  const groups = plannerGroups();
  const lines = [`[5×5 콘텐츠 목록] 주제: ${state.topic}`, ""];
  groups.forEach(({ account, contents }, gi) => {
    lines.push(`${gi + 1}. ${account.name} (@${account.handle})`);
    contents.forEach((c, ci) => {
      lines.push(`   ${ci + 1}) ${c.title} — 조회 ${c.views == null ? "확인 불가" : fmt(c.views) + "회"}`);
      lines.push(`      ${c.url}`);
    });
    lines.push("");
  });
  const text = lines.join("\n").trim();
  try {
    await navigator.clipboard.writeText(text);
    $("copyStatus").textContent = "복사했습니다. 메모장이나 노션에 붙여넣어 주제 선정에 쓰세요.";
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
    $("copyStatus").textContent = "복사했습니다. 메모장이나 노션에 붙여넣어 주제 선정에 쓰세요.";
  }
}

function setTopic(topic) {
  state.topic = resolveTopic(topic);
  state.detailId = null;
  $("topicInput").value = state.topic;
  renderChips();
  renderMain();
}

function setRegion(region) {
  state.region = region;
  state.detailId = null;
  $("tabDomestic").classList.toggle("active", region === "domestic");
  $("tabGlobal").classList.toggle("active", region === "global");
  $("tabDomestic").setAttribute("aria-selected", region === "domestic");
  $("tabGlobal").setAttribute("aria-selected", region === "global");
  renderMain();
}

async function init() {
  try {
    const res = await fetch("data.json");
    if (!res.ok) throw new Error(res.status);
    state.data = await res.json();
  } catch {
    $("mainView").innerHTML = `<div class="empty"><h2>데이터를 불러오지 못했습니다</h2>
      <p>이 페이지는 정적 서버나 GitHub Pages에서 열어야 data.json을 읽을 수 있습니다.</p></div>`;
    return;
  }
  $("dataNote").textContent =
    `데이터 기준일 ${state.data.meta.asOf} · ${state.data.meta.note} 현재 국내 ${state.data.accounts.filter((a) => a.region === "domestic").length}곳 수집, 해외는 수집 중입니다.`;
  $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); setTopic($("topicInput").value); });
  $("tabDomestic").addEventListener("click", () => setRegion("domestic"));
  $("tabGlobal").addEventListener("click", () => setRegion("global"));
  $("contentOnly").addEventListener("change", (e) => { state.contentOnly = e.target.checked; state.detailId = null; renderMain(); });
  $("copyPlanner").addEventListener("click", copyPlanner);
  $("clearPlanner").addEventListener("click", () => { state.picked.clear(); $("copyStatus").textContent = ""; renderPlanner(); renderMain(); });
  setTopic(state.topic);
  renderPlanner();
}

init();
