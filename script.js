// =========================================
// Amor AI - JavaScript
// 5주차: 이메일 신청 확인 (submit) -> 9주차에 알림 신청 폼으로 개선
// 6주차: 탭 전환 (click), 실시간 이메일 검사 (input),
//        상황별 추천 답장 (change)
// 7주차: AI 답장 상담 흐름 (시작 → 입력 → 선택 → 확인 → 완료)
// 중간고사: 내 답장 보관함 (저장 → 찾기 → 열기·다시 상담 → 삭제·되돌리기)
// 9주차: 소식 알림 신청 폼 (조건부 입력, 실시간 검증, 제출 상태) + 답장 복사
// 10주차: 현재 위치 메뉴(aria-current), 모바일 메뉴(aria-expanded), 보관함 필터 버튼(aria-pressed)
// 11주차: 접근성 - 탭 방향키, 단계 이동 시 초점 이동, 오류-입력칸 연결(aria-invalid), 버튼 이름, 움직임 줄이기
// 12주차: 재사용 UI 컴포넌트 - initTabs(탭), initAccordion(아코디언), openModal/closeModal(모달)
// 13주차: 작성 상태 복구 - 상담 입력값·선택값·진행 단계를 탭에 임시 보관하고 새로고침 후 복구
// 14주차: 사용성 개선 - 첫 화면 상담 바로가기, 완료 화면 저장 위치·추천 이유 접기, 모바일 글씨 크기
// 기말: 저장 실패 처리 - 브라우저가 저장을 막으면 성공으로 표시하지 않고, 답장·메모를 그대로 둔 채 다시 시도하게 함
// 기말: 저장 후 다음 행동 - '내 보관함에서 열어 보기'로 방금 저장한 답장을 바로 열기
// =========================================


// 11주차: '움직임 줄이기' 설정을 켠 사용자에게는 부드러운 스크롤 대신 바로 이동
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function scrollMode() {
    return reduceMotion.matches ? "auto" : "smooth";
}


// =========================================
// 12주차: 재사용 UI 컴포넌트
// 같은 마크업 규칙(클래스·data 속성)만 지키면 어느 영역에서든 다시 쓸 수 있도록 함수로 정리
// =========================================

// -----------------------------------------
// 컴포넌트 ① 탭 (6주차 탭을 재사용 함수로 개선)
// 사용법: initTabs(role="tablist" 요소, { onChange })
//   - 탭 버튼: role="tab", aria-controls="패널 id" / 패널: role="tabpanel"
//   - 클릭, ←/→/Home/End 로 전환, 선택 탭만 Tab 순서에 포함
// -----------------------------------------
function initTabs(tablist, options) {
    const settings = Object.assign({ onChange: null }, options);
    const buttons = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    const panels = buttons.map(function (button) {
        return document.getElementById(button.getAttribute("aria-controls"));
    });

    function select(index, moveFocus) {
        buttons.forEach(function (button, i) {
            const selected = i === index;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-selected", selected ? "true" : "false");
            if (selected) {
                button.removeAttribute("tabindex");
            } else {
                button.setAttribute("tabindex", "-1"); // 선택 안 된 탭은 Tab 순서에서 제외
            }
            panels[i].classList.toggle("active", selected);
        });
        if (moveFocus) buttons[index].focus();
        if (settings.onChange) settings.onChange(buttons[index], panels[index]);
    }

    buttons.forEach(function (button, index) {
        button.addEventListener("click", function () {
            select(index, false);
        });
        button.addEventListener("keydown", function (event) {
            let next = null;
            if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
            if (event.key === "ArrowLeft") next = (index - 1 + buttons.length) % buttons.length;
            if (event.key === "Home") next = 0;
            if (event.key === "End") next = buttons.length - 1;
            if (next === null) return;
            event.preventDefault();
            select(next, true);
        });
    });

    const initial = buttons.findIndex(function (b) { return b.getAttribute("aria-selected") === "true"; });
    select(initial === -1 ? 0 : initial, false);
    return { select: select };
}


// -----------------------------------------
// 컴포넌트 ② 아코디언
// 사용법: initAccordion(.accordion 요소, { single, onChange })
//   - 질문 버튼: .accordion-trigger, aria-expanded, aria-controls="답변 id"
//   - 답변: .accordion-panel (hidden으로 접힘)
//   - single: true 이면 한 번에 하나만 펼침
//   - 클릭·Enter·Space로 펼치기/접기, ↑/↓/Home/End로 질문 사이 이동
// -----------------------------------------
function initAccordion(root, options) {
    const settings = Object.assign({ single: false, onChange: null }, options);
    const triggers = Array.prototype.slice.call(root.querySelectorAll(".accordion-trigger"));

    function isOpen(trigger) {
        return trigger.getAttribute("aria-expanded") === "true";
    }

    // 상태를 aria-expanded, 답변 표시, 문구(펼치기/접기), 스타일 클래스에 함께 반영
    function setItem(trigger, open) {
        const panel = document.getElementById(trigger.getAttribute("aria-controls"));
        trigger.setAttribute("aria-expanded", open ? "true" : "false");
        panel.hidden = !open;
        trigger.closest(".accordion-item").classList.toggle("is-open", open);
        const state = trigger.querySelector(".accordion-state");
        if (state) state.textContent = open ? "접기 −" : "펼치기 ＋";
    }

    function countOpen() {
        return triggers.filter(isOpen).length;
    }

    function notify() {
        if (settings.onChange) settings.onChange(countOpen(), triggers.length);
    }

    function toggle(trigger) {
        const open = !isOpen(trigger);
        if (open && settings.single) {
            triggers.forEach(function (other) {
                if (other !== trigger) setItem(other, false);
            });
        }
        setItem(trigger, open);
        notify();
    }

    function setAll(open) {
        triggers.forEach(function (trigger) { setItem(trigger, open); });
        notify();
    }

    triggers.forEach(function (trigger, index) {
        trigger.addEventListener("click", function () {
            toggle(trigger);
        });
        trigger.addEventListener("keydown", function (event) {
            let next = null;
            if (event.key === "ArrowDown") next = (index + 1) % triggers.length;
            if (event.key === "ArrowUp") next = (index - 1 + triggers.length) % triggers.length;
            if (event.key === "Home") next = 0;
            if (event.key === "End") next = triggers.length - 1;
            if (next === null) return;
            event.preventDefault();
            triggers[next].focus();
        });
        setItem(trigger, isOpen(trigger));
    });
    notify();

    return { setAll: setAll, countOpen: countOpen, total: triggers.length };
}


// -----------------------------------------
// 컴포넌트 ③ 모달 (<dialog> 사용)
// 사용법: 여는 버튼에 data-modal-open="모달 id", 닫는 버튼에 data-modal-close
//   - Esc·바깥(어두운 영역) 클릭·닫기 버튼으로 닫힘, 열려 있는 동안 뒤 화면은 조작 불가
//   - 열면 data-modal-initial 요소로 초점, 닫으면 연 버튼으로 초점 복귀
//   - 열릴 때 "modal:open" 이벤트를 보내서 내용별 준비 작업을 연결
// -----------------------------------------
const modalReturnFocus = new Map();

function openModal(id, trigger) {
    const dialog = document.getElementById(id);
    if (!dialog || dialog.open) return;
    modalReturnFocus.set(dialog, trigger || document.activeElement);
    dialog.dispatchEvent(new CustomEvent("modal:open"));

    if (typeof dialog.showModal === "function") {
        dialog.showModal();
    } else {
        dialog.setAttribute("open", ""); // 오래된 브라우저 대비
    }
    document.body.classList.add("modal-open");
    if (trigger) trigger.setAttribute("aria-expanded", "true");

    const first = dialog.querySelector("[data-modal-initial]") || dialog.querySelector("button");
    if (first) first.focus();
}

// 닫힌 뒤 초점 돌려주기: 연 버튼(또는 지정한 요소), 없거나 비활성이면 대체 위치
function restoreModalFocus(dialog) {
    let target = modalReturnFocus.get(dialog);
    if (!target || !document.body.contains(target) || target.disabled) {
        target = document.querySelector(dialog.dataset.fallbackFocus || "main");
    }
    if (target) target.focus();
}

// returnTo를 주면 연 버튼 대신 그 요소로 초점을 돌려줌
function closeModal(dialog, returnTo) {
    if (!dialog || !dialog.open) return;
    if (returnTo) modalReturnFocus.set(dialog, returnTo);
    if (typeof dialog.close === "function") {
        dialog.close();
    } else {
        dialog.removeAttribute("open");
        dialog.dispatchEvent(new Event("close"));
    }
    restoreModalFocus(dialog); // 브라우저 기본 초점 복원보다 우선 적용
}

document.querySelectorAll("dialog.modal").forEach(function (dialog) {
    // Esc(cancel)·close() 모두 여기서 마무리: 스크롤 잠금 해제 + 초점 복귀
    dialog.addEventListener("close", function () {
        document.body.classList.remove("modal-open");
        document.querySelectorAll('[data-modal-open="' + dialog.id + '"]').forEach(function (button) {
            button.setAttribute("aria-expanded", "false");
        });
        restoreModalFocus(dialog); // Esc로 닫힌 경우
    });

    // 열려 있는 동안 Tab / Shift+Tab 이 모달 안에서만 돌도록
    dialog.addEventListener("keydown", function (event) {
        if (event.key !== "Tab") return;
        const items = Array.prototype.filter.call(
            dialog.querySelectorAll("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])"),
            function (el) { return !el.disabled && el.offsetParent !== null; }
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    // 바깥 어두운 영역 클릭 시 닫기 (모달 상자 안 클릭은 무시)
    dialog.addEventListener("click", function (event) {
        if (event.target === dialog) closeModal(dialog);
    });
});

// 공통 이벤트 처리: 여는 버튼·닫는 버튼을 한 곳에서 처리 (이벤트 위임)
document.addEventListener("click", function (event) {
    const opener = event.target.closest("[data-modal-open]");
    if (opener && !opener.disabled) {
        openModal(opener.dataset.modalOpen, opener);
        return;
    }
    const closer = event.target.closest("[data-modal-close]");
    if (closer) closeModal(closer.closest("dialog.modal"));
});


// -----------------------------------------
// 6주차 ① 탭 UI → 12주차 initTabs 컴포넌트로 적용
// -----------------------------------------
const featureTabs = initTabs(document.querySelector("#tabs [role=\"tablist\"]"));


// -----------------------------------------
// 6주차 ② 상황별 추천 답장 (change 이벤트)
// -----------------------------------------
const situationSelect = document.querySelector("#situation");
const replyBox = document.querySelector("#reply-box");

const replies = {
    some: "\"오늘 얘기 너무 재밌었어 😊 다음엔 네가 말한 그 카페 같이 가볼래?\"",
    dating: "\"오늘 하루 고생 많았어. 퇴근하면 잠깐 통화할래? 목소리 듣고 싶어 💗\"",
    fight: "\"아까는 내가 말이 좀 심했던 것 같아. 네 마음 먼저 듣고 싶어. 이야기할 수 있을 때 알려줘.\""
};

function showReply() {
    const situation = situationSelect.value;

    if (situation === "") {
        replyBox.textContent = "상황을 선택하면 상황별 예시 답장을 보여드려요.";
        replyBox.className = "reply-box";
        document.querySelector("#reply-copy-row").hidden = true;
    } else {
        replyBox.textContent = "💬 상황별 예시 답장: " + replies[situation];
        replyBox.className = "reply-box " + situation; // 상황마다 색상 변경
        document.querySelector("#reply-copy-row").hidden = false;
    }
    document.querySelector("#copy-feedback-tab").textContent = "";
}

situationSelect.addEventListener("change", showReply);


// -----------------------------------------
// 7주차: AI 답장 상담 흐름 (시작 → 입력 → 선택 → 확인 → 완료)
// -----------------------------------------
const stepPanels = document.querySelectorAll(".step-panel");
const progressItems = document.querySelectorAll(".progress li");

const nicknameInput = document.querySelector("#consult-nickname");
const concernInput = document.querySelector("#consult-concern");
const concernCount = document.querySelector("#concern-count");
const relationInputs = document.querySelectorAll('input[name="relation"]');
const toneSelect = document.querySelector("#consult-tone");

const nicknameError = document.querySelector("#nickname-error");
const concernError = document.querySelector("#concern-error");
const relationError = document.querySelector("#relation-error");
const toneError = document.querySelector("#tone-error");

const MIN_CONCERN = 10; // 고민 내용 최소 글자 수

const relationLabels = { some: "썸 타는 중", dating: "연애 중", fight: "다툰 후" };
const toneLabels = { sweet: "다정하게", honest: "솔직하게", fun: "유쾌하게" };

const consultReplies = {
    some: {
        sweet: "오늘 너랑 얘기하니까 하루가 금방 갔어. 다음에 또 이야기하고 싶다 😊",
        honest: "솔직히 너랑 더 친해지고 싶어. 이번 주말에 시간 괜찮으면 밥 한번 먹을래?",
        fun: "너랑 톡하다가 배터리 다 닳았어 🔋 책임지고 커피 한 잔 사줘야 해!"
    },
    dating: {
        sweet: "오늘도 고생 많았어. 네 생각하면서 버텼어. 이따 목소리 듣고 싶어 💗",
        honest: "요즘 바빠서 대화가 줄어든 것 같아 아쉬웠어. 이번 주에 우리 시간 좀 내자.",
        fun: "오늘의 할 일: 1. 퇴근 2. 너한테 전화하기 3. 또 전화하기 📞"
    },
    fight: {
        sweet: "아까는 내가 미안했어. 다투는 것보다 네 마음을 아는 게 더 중요해.",
        honest: "서운했던 점도 있지만 내 말투도 심했던 것 같아. 차분히 다시 얘기하고 싶어.",
        fun: "화해의 의미로 네가 좋아하는 떡볶이 쏠게 🍢 그리고 진지하게, 미안해."
    }
};

// 단계 이동: 해당 단계 화면만 보여주고 진행 표시 갱신
// 11주차: moveFocus가 true면 새 단계의 제목으로 키보드 초점을 옮겨 화면이 바뀐 것을 알림
function goToStep(step, moveFocus) {
    let activePanel = null;
    stepPanels.forEach(function (panel) {
        const isActive = Number(panel.dataset.step) === step;
        panel.classList.toggle("active", isActive);
        if (isActive) activePanel = panel;
    });
    progressItems.forEach(function (item, index) {
        item.classList.toggle("active", index + 1 === step);
        item.classList.toggle("done", index + 1 < step);
        if (index + 1 === step) {
            item.setAttribute("aria-current", "step");
        } else {
            item.removeAttribute("aria-current");
        }
    });
    if (moveFocus !== false && activePanel) {
        const title = activePanel.querySelector(".step-title");
        if (title) title.focus();
    }
    saveDraft(); // 13주차: 단계가 바뀔 때마다 진행 단계 임시 저장
}

// 오류 표시 / 지우기
function setError(field, errorEl, text) {
    errorEl.textContent = "✗ " + text;   // 11주차: 색뿐 아니라 기호로도 오류 표시
    if (field) {
        field.classList.add("invalid");
        field.setAttribute("aria-invalid", "true");
    }
}

function clearError(field, errorEl) {
    errorEl.textContent = "";
    if (field) {
        field.classList.remove("invalid");
        field.removeAttribute("aria-invalid");
    }
}

function getSelectedRelation() {
    let selected = "";
    relationInputs.forEach(function (input) {
        if (input.checked) selected = input.value;
    });
    return selected;
}

// ② 입력 단계 검사: 필수값이 비거나 짧으면 다음 단계로 못 넘어감
function validateInputStep() {
    const nickname = nicknameInput.value.trim();
    const concern = concernInput.value.trim();
    let valid = true;

    if (nickname === "") {
        setError(nicknameInput, nicknameError, "닉네임을 입력해 주세요.");
        valid = false;
    } else {
        clearError(nicknameInput, nicknameError);
    }

    if (concern === "") {
        setError(concernInput, concernError, "고민 내용을 입력해 주세요.");
        valid = false;
    } else if (concern.length < MIN_CONCERN) {
        setError(concernInput, concernError, "고민을 " + MIN_CONCERN + "자 이상 적어 주세요. (지금 " + concern.length + "자)");
        valid = false;
    } else {
        clearError(concernInput, concernError);
    }

    if (!valid) {
        const firstInvalid = document.querySelector("#consult .invalid");
        if (firstInvalid) firstInvalid.focus();
    }
    return valid;
}

// ③ 선택 단계 검사
function validateChoiceStep() {
    let valid = true;

    if (getSelectedRelation() === "") {
        setError(null, relationError, "지금 관계 상황을 하나 골라 주세요.");
        valid = false;
    } else {
        clearError(null, relationError);
    }

    if (toneSelect.value === "") {
        setError(toneSelect, toneError, "답장 톤을 선택해 주세요.");
        valid = false;
    } else {
        clearError(toneSelect, toneError);
    }

    // 11주차: 키보드 사용자를 고쳐야 할 첫 항목으로 안내
    if (!valid) {
        if (getSelectedRelation() === "") relationInputs[0].focus();
        else toneSelect.focus();
    }
    return valid;
}

// ④ 확인 화면: 들어올 때마다 현재 입력·선택값으로 새로 채움 (수정값 재반영)
function fillSummary() {
    document.querySelector("#summary-nickname").textContent = nicknameInput.value.trim();
    document.querySelector("#summary-concern").textContent = concernInput.value.trim();
    document.querySelector("#summary-relation").textContent = relationLabels[getSelectedRelation()];
    document.querySelector("#summary-tone").textContent = toneLabels[toneSelect.value];
}

// ⑤ 완료 화면
// -----------------------------------------
// 13주차 수정: 추천 답장을 고민 내용에 맞춰 더 구체적으로
// 근거: 사용자 테스트 P01 사후 응답 "조금 더 내용이 구체적이었으면 좋겠다" (쉬움 3점)
// 고민 내용에서 상황 단어를 찾아 맞춤 문장을 덧붙이고, 추천 이유와 보내기 전 팁을 함께 보여 줌
// -----------------------------------------
const concernTopics = [
    { label: "연락·답장", words: ["연락", "답장", "카톡", "문자", "읽씹", "늦게", "늦어", "늦었"], line: "연락이 늦어서 신경 쓰이게 했다면 미안해." },
    { label: "약속·만남", words: ["약속", "데이트", "주말", "만나", "보자"], line: "이번 주에 시간 맞춰서 얼굴 보고 얘기하자." },
    { label: "서운한 마음", words: ["서운", "섭섭", "속상", "상처"], line: "네가 서운했던 마음, 가볍게 넘기지 않을게." },
    { label: "기념일·선물", words: ["생일", "기념일", "선물"], line: "다가오는 날은 내가 제대로 챙길게." },
    { label: "바쁜 일상", words: ["바빠", "바쁘", "야근", "시험", "일이 많"], line: "요즘 바빠도 너를 계속 생각하고 있어." }
];

const relationReasons = {
    some: "썸 단계에서는 부담을 주지 않으면서 다음 대화나 만남으로 자연스럽게 이어지는 말이 좋아요.",
    dating: "연애 중에는 상대의 하루를 먼저 챙기고, 내 마음을 솔직하게 표현하는 말이 좋아요.",
    fight: "다툰 뒤에는 누가 옳은지보다 내 잘못을 먼저 인정하고 대화를 다시 여는 말이 좋아요."
};
const toneReasons = {
    sweet: "'다정하게'를 골라서 따뜻한 표현을 넣었어요.",
    honest: "'솔직하게'를 골라서 하고 싶은 말을 돌리지 않고 담았어요.",
    fun: "'유쾌하게'를 골라서 가볍게 웃을 수 있는 표현을 넣었어요."
};
const relationTips = {
    some: "보낸 뒤 연달아 메시지를 보내기보다 상대의 반응을 기다려 보세요.",
    dating: "짧게라도 상대의 하루를 묻는 질문을 하나 덧붙이면 대화가 이어져요.",
    fight: "감정이 조금 가라앉은 뒤에 보내고, 변명보다 다음에 어떻게 할지를 덧붙여 보세요."
};

// 고민 내용에서 상황 찾기 (최대 2개)
function findConcernTopics(concern) {
    return concernTopics.filter(function (topic) {
        return topic.words.some(function (word) { return concern.includes(word); });
    }).slice(0, 2);
}

function showResult() {
    const relation = getSelectedRelation();
    const tone = toneSelect.value;
    const concern = concernInput.value.trim();
    const base = consultReplies[relation][tone];
    const topics = findConcernTopics(concern);
    const tailored = topics.map(function (topic) { return topic.line; }).join(" ");
    const fullReply = tailored ? base + " " + tailored : base;

    document.querySelector("#result-title").textContent =
        nicknameInput.value.trim() + "님을 위한 추천 답장이 도착했어요";

    // 고민에 맞춰 덧붙인 문장은 굵게 표시
    const replyEl = document.querySelector("#result-reply");
    replyEl.textContent = "\"" + base;
    if (tailored) {
        replyEl.appendChild(document.createTextNode(" "));
        const strong = document.createElement("strong");
        strong.className = "tailored";
        strong.textContent = tailored;
        replyEl.appendChild(strong);
    }
    replyEl.appendChild(document.createTextNode("\""));

    document.querySelector("#result-meta").textContent =
        relationLabels[relation] + " · " + toneLabels[tone];

    document.querySelector("#detail-keyword").textContent = topics.length > 0
        ? "'" + topics.map(function (t) { return t.label; }).join("', '") + "' → 굵게 표시한 문장을 고민에 맞춰 덧붙였어요."
        : "특별한 상황 단어를 찾지 못했어요. 고민에 '연락', '약속', '서운' 같은 상황을 적으면 더 구체적인 답장을 추천해 드려요.";
    document.querySelector("#detail-reason").textContent = relationReasons[relation] + " " + toneReasons[tone];
    document.querySelector("#detail-tip").textContent = relationTips[relation];

    // 중간고사: 보관함에 저장할 현재 결과 기억
    currentResult = {
        nickname: nicknameInput.value.trim(),
        concern: concern,
        relation: relation,
        tone: tone,
        reply: fullReply
    };
    resetSaveState();
    document.querySelector("#copy-feedback-result").textContent = "";
    if (isSaved(currentResult)) {
        syncSaveButton();
        showSaveFeedback("이미 보관함에 저장된 답장이에요. 아래 보관함에서 확인할 수 있어요.", "warn");
    }
}

// 고민 글자 수 실시간 표시
function updateConcernCount() {
    const length = concernInput.value.trim().length;
    // 11주차: 충족 여부를 색뿐 아니라 문구로도 안내
    if (length >= MIN_CONCERN) {
        concernCount.textContent = "✓ " + length + "자 · " + MIN_CONCERN + "자 이상 조건 충족";
    } else {
        concernCount.textContent = length + "자 / " + MIN_CONCERN + "자 이상 (" + (MIN_CONCERN - length) + "자 더 필요해요)";
    }
    concernCount.classList.toggle("enough", length >= MIN_CONCERN);
}

// 다시 시작: 입력·선택·오류·진행 상태 모두 초기화
function resetConsult() {
    nicknameInput.value = "";
    concernInput.value = "";
    relationInputs.forEach(function (input) { input.checked = false; });
    toneSelect.value = "";
    clearError(nicknameInput, nicknameError);
    clearError(concernInput, concernError);
    clearError(null, relationError);
    clearError(toneSelect, toneError);
    updateConcernCount();
    currentResult = null;   // 중간고사: 저장 상태도 초기화 (보관함 목록은 유지)
    resetSaveState();
    goToStep(1);
    clearDraft();           // 13주차: 처음부터 다시 하면 임시 저장값도 삭제
}

// 버튼 클릭 연결
document.querySelector("#btn-start").addEventListener("click", function () {
    goToStep(2);
    nicknameInput.focus();
});

document.querySelector("#btn-to-choice").addEventListener("click", function () {
    if (validateInputStep()) goToStep(3);
});

document.querySelector("#btn-back-input").addEventListener("click", function () {
    goToStep(2); // 값을 지우지 않으므로 입력 내용이 그대로 유지됨
});

document.querySelector("#btn-to-confirm").addEventListener("click", function () {
    if (validateChoiceStep()) {
        fillSummary();
        goToStep(4);
    }
});

document.querySelector("#btn-back-choice").addEventListener("click", function () {
    goToStep(3);
});

document.querySelector("#btn-edit-input").addEventListener("click", function () {
    goToStep(2);
});

document.querySelector("#btn-complete").addEventListener("click", function () {
    showResult();
    goToStep(5);
});

document.querySelector("#btn-restart").addEventListener("click", resetConsult);

// 입력·선택하면 해당 오류 문구 바로 지우기
nicknameInput.addEventListener("input", function () {
    if (nicknameInput.value.trim() !== "") clearError(nicknameInput, nicknameError);
});

concernInput.addEventListener("input", function () {
    updateConcernCount();
    if (concernInput.value.trim().length >= MIN_CONCERN) clearError(concernInput, concernError);
});

relationInputs.forEach(function (input) {
    input.addEventListener("change", function () {
        clearError(null, relationError);
    });
});

toneSelect.addEventListener("change", function () {
    if (toneSelect.value !== "") clearError(toneSelect, toneError);
});

updateConcernCount();
goToStep(1, false);



// -----------------------------------------
// 중간고사: 내 답장 보관함
// 완료한 추천 답장을 저장 → 키워드·상황으로 찾기 → 열기·다시 상담 → 삭제·되돌리기
// -----------------------------------------
const MAX_MEMO = 20;
const STORAGE_KEY = "amor-saved-replies";

const memoInput = document.querySelector("#save-memo");
const memoError = document.querySelector("#memo-error");
const saveButton = document.querySelector("#btn-save");
const saveFeedback = document.querySelector("#save-feedback");

const savedCount = document.querySelector("#saved-count");
const savedSearch = document.querySelector("#saved-search");
const filterButtons = document.querySelectorAll(".filter-button");
let currentFilter = "all"; // 10주차: 선택한 관계 상황 필터
const clearAllButton = document.querySelector("#btn-clear-all"); // 12주차
const savedNotice = document.querySelector("#saved-notice");     // 12주차
const savedList = document.querySelector("#saved-list");
const savedEmpty = document.querySelector("#saved-empty");
const savedEmptyText = document.querySelector("#saved-empty-text");
const savedEmptyAction = document.querySelector("#saved-empty-action");
const savedDetail = document.querySelector("#saved-detail");
const undoBar = document.querySelector("#undo-bar");
const undoText = document.querySelector("#undo-text");

let currentResult = null;        // 완료 화면에 보이는 결과
let savedReplies = loadSaved();  // 보관함 목록
let openedId = null;             // 지금 열어 본 항목
let lastDeleted = null;          // 되돌리기용 { item, index }

// 새로고침해도 목록이 남도록 브라우저에 저장 (실패해도 페이지는 동작)
function loadSaved() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

// 기말 수정: 저장에 성공했는지 true/false로 알려 줌
// (전에는 실패해도 아무 표시 없이 넘어가서, 저장된 줄 알았던 답장이 새로고침 후 사라졌음)
function persistSaved() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedReplies));
        return true;
    } catch (e) {
        return false;
    }
}

// 삭제·되돌리기·비우기처럼 목록을 바꿨는데 저장되지 않았을 때 알림
function warnNotPersisted() {
    // 목록을 다시 그린 뒤에 표시되도록 한 박자 늦춤
    setTimeout(function () {
        savedNotice.textContent = "⚠ 이 브라우저에 변경 내용을 저장하지 못했어요. 새로고침하면 이전 목록으로 돌아갈 수 있어요.";
        savedNotice.className = "saved-notice warn";
    }, 0);
}

function findSaved(id) {
    return savedReplies.find(function (item) { return item.id === id; });
}

function isSaved(result) {
    return savedReplies.some(function (item) {
        return item.reply === result.reply && item.concern === result.concern;
    });
}

function formatDate(time) {
    const d = new Date(time);
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

// ---- 완료 화면: 저장 ----
function showSaveFeedback(text, type) {
    saveFeedback.textContent = text;
    saveFeedback.className = "save-feedback " + type;
}

function resetSaveState() {
    memoInput.value = "";
    memoInput.disabled = false;
    clearError(memoInput, memoError);
    saveFeedback.textContent = "";
    saveFeedback.className = "save-feedback";
    saveButton.textContent = "보관함에 저장";
    saveButton.disabled = false;
    document.querySelector("#btn-go-saved").hidden = true;
}

// 보관함 상태에 맞춰 저장 버튼 상태 맞추기 (삭제·되돌리기 후)
function syncSaveButton() {
    if (!currentResult) return;
    const saved = isSaved(currentResult);
    saveButton.disabled = saved;
    memoInput.disabled = saved;
    saveButton.textContent = saved ? "저장 완료" : "보관함에 저장";
    // 기말: 보관함에 실제로 들어 있을 때만 '내 보관함에서 열어 보기' 표시
    document.querySelector("#btn-go-saved").hidden = !saved;
}

function handleSave() {
    if (!currentResult) return;

    const memo = memoInput.value.trim();

    if (memo.length > MAX_MEMO) {
        setError(memoInput, memoError, "메모는 " + MAX_MEMO + "자 이내로 줄여 주세요. (지금 " + memo.length + "자)");
        memoInput.focus();
        return;
    }
    clearError(memoInput, memoError);

    if (isSaved(currentResult)) {
        showSaveFeedback("이미 보관함에 있는 답장이에요. 아래 보관함에서 확인해 보세요.", "warn");
        syncSaveButton();
        return;
    }

    const now = Date.now();
    savedReplies.unshift({
        id: now,
        nickname: currentResult.nickname,
        concern: currentResult.concern,
        relation: currentResult.relation,
        tone: currentResult.tone,
        reply: currentResult.reply,
        memo: memo,
        savedAt: now
    });

    // 기말 수정: 저장 실패 → 방금 넣은 항목을 되돌리고, 답장·메모·임시 저장값은 그대로 둔 채 다시 시도
    if (!persistSaved()) {
        savedReplies.shift();
        renderSaved();
        syncSaveButton();
        saveButton.textContent = "다시 저장하기";
        showSaveFeedback("✗ 보관함에 저장하지 못했어요. 브라우저 설정으로 저장이 막혀 있거나 저장 공간이 부족할 수 있어요. 답장과 메모는 그대로 있으니 '추천 답장 복사'로 먼저 챙겨 두고, 잠시 후 '다시 저장하기'를 눌러 주세요.", "error");
        return;
    }
    hideUndo();
    renderSaved();

    showSaveFeedback("💾 보관함에 저장했어요! 지금 " + savedReplies.length + "개가 보관되어 있어요.", "success");
    syncSaveButton();

    // 13주차: 최종 저장에 성공했으니 임시 저장값 삭제
    clearDraft();
    setDraftStatus("보관함에 저장을 마쳐서 임시 저장한 작성 내용은 지웠어요.", "done");
}

// ---- 보관함 목록: 찾기 ----
function getFilteredReplies() {
    const keyword = savedSearch.value.trim().toLowerCase();
    const relation = currentFilter;

    return savedReplies.filter(function (item) {
        const matchRelation = relation === "all" || item.relation === relation;
        const text = (item.memo + " " + item.concern + " " + item.reply + " " + item.nickname).toLowerCase();
        const matchKeyword = keyword === "" || text.includes(keyword);
        return matchRelation && matchKeyword;
    });
}

function showEmpty(text, actionLabel, action) {
    savedEmpty.hidden = false;
    savedEmptyText.textContent = text;
    savedEmptyAction.textContent = actionLabel;
    savedEmptyAction.dataset.action = action;
}

function renderSaved() {
    const list = getFilteredReplies();
    savedList.innerHTML = "";

    updateFilterButtons();
    const filterName = currentFilter === "all" ? "전체" : "'" + relationLabels[currentFilter] + "'";

    if (savedReplies.length === 0) {
        // 경우 1: 보관함 자체가 비어 있음
        savedCount.textContent = "보관된 답장 0개";
        showEmpty("아직 저장한 답장이 없어요. 위의 AI 답장 상담을 끝까지 진행한 뒤 '보관함에 저장'을 눌러 보세요.",
            "상담하러 가기", "consult");
    } else if (list.length === 0) {
        // 경우 2: 답장은 있지만 선택한 조건에 맞는 것만 없음
        savedCount.textContent = filterName + " 답장 0개 표시 (전체 " + savedReplies.length + "개 보관 중)";
        const keyword = savedSearch.value.trim();
        let text;
        if (keyword !== "" && currentFilter !== "all") {
            text = filterName + " 답장 중 '" + keyword + "'이(가) 들어간 답장이 없어요. 키워드를 바꾸거나 '전체'를 눌러 보세요.";
        } else if (keyword !== "") {
            text = "'" + keyword + "'이(가) 들어간 답장이 없어요. 다른 키워드로 찾아 보세요.";
        } else {
            text = filterName + " 상황으로 저장한 답장은 아직 없어요. 다른 상황을 고르거나, 이 상황으로 상담을 받아 저장해 보세요.";
        }
        showEmpty(text, "전체 답장 보기", "reset");
    } else {
        savedCount.textContent = filterName + " 답장 " + list.length + "개 표시 (전체 " + savedReplies.length + "개 보관 중)";
        savedEmpty.hidden = true;
        list.forEach(function (item) {
            savedList.appendChild(createCard(item));
        });
    }

    // 열어 둔 항목이 삭제됐으면 상세 닫기
    if (openedId !== null && !findSaved(openedId)) {
        closeDetail();
    }
}

// 11주차: 스크린리더가 "열기" 버튼이 어떤 답장의 것인지 알 수 있도록 이름 만들기
function cardName(item) {
    return "'" + (item.memo || item.reply.slice(0, 15) + "…") + "' (" + relationLabels[item.relation] + ")";
}

function createCard(item) {
    const li = document.createElement("li");
    li.className = "saved-card" + (item.id === openedId ? " opened" : "");

    const meta = document.createElement("p");
    meta.className = "saved-meta";
    meta.textContent = relationLabels[item.relation] + " · " + toneLabels[item.tone] + " · " + formatDate(item.savedAt);

    const memo = document.createElement("p");
    memo.className = "saved-memo" + (item.memo ? "" : " empty");
    memo.textContent = item.memo || "메모 없음";

    const preview = document.createElement("p");
    preview.className = "saved-preview";
    preview.textContent = item.reply;

    const actions = document.createElement("div");
    actions.className = "saved-actions";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "secondary";
    openButton.textContent = item.id === openedId ? "열려 있음" : "열기";
    openButton.dataset.openId = item.id;
    openButton.setAttribute("aria-label", cardName(item) + " 답장 " + (item.id === openedId ? "(열려 있음)" : "열기"));
    openButton.addEventListener("click", function () { openDetail(item.id); });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "danger";
    deleteButton.textContent = "삭제";
    deleteButton.setAttribute("aria-label", cardName(item) + " 답장 삭제");
    deleteButton.addEventListener("click", function () { deleteReply(item.id); });

    actions.append(openButton, deleteButton);
    li.append(meta, memo, preview, actions);
    return li;
}

// ---- 열기 / 닫기 ----
function openDetail(id) {
    const item = findSaved(id);
    if (!item) return;

    openedId = id;
    document.querySelector("#detail-memo").textContent = item.memo || "메모 없는 답장";
    document.querySelector("#detail-meta").textContent =
        relationLabels[item.relation] + " · " + toneLabels[item.tone] + " · " + formatDate(item.savedAt) + " 저장";
    document.querySelector("#detail-nickname").textContent = item.nickname;
    document.querySelector("#detail-concern").textContent = item.concern;
    document.querySelector("#detail-reply").textContent = "\"" + item.reply + "\"";
    document.querySelector("#copy-feedback-detail").textContent = "";
    savedDetail.hidden = false;

    renderSaved();
    savedDetail.scrollIntoView({ behavior: scrollMode(), block: "nearest" });
    document.querySelector("#detail-memo").focus({ preventScroll: true }); // 11주차
}

// 11주차: 목록 카드의 '열기' 버튼으로 초점 되돌리기
function focusCardButton(id) {
    const button = savedList.querySelector('button[data-open-id="' + id + '"]');
    if (button) {
        button.focus();
    } else {
        document.querySelector("#saved-title").setAttribute("tabindex", "-1");
        document.querySelector("#saved-title").focus();
    }
}

function closeDetail() {
    openedId = null;
    savedDetail.hidden = true;
}

// 저장한 내용으로 7주차 상담 흐름에 다시 들어가기 (확인 단계로 이동)
function reuseReply() {
    const item = findSaved(openedId);
    if (!item) return;

    nicknameInput.value = item.nickname;
    concernInput.value = item.concern;
    relationInputs.forEach(function (input) {
        input.checked = input.value === item.relation;
    });
    toneSelect.value = item.tone;

    clearError(nicknameInput, nicknameError);
    clearError(concernInput, concernError);
    clearError(null, relationError);
    clearError(toneSelect, toneError);
    updateConcernCount();

    fillSummary();
    goToStep(4);
    document.querySelector("#consult").scrollIntoView({ behavior: scrollMode(), block: "start" });
}

// ---- 삭제 / 되돌리기 ----
function hideUndo() {
    undoBar.hidden = true;
    lastDeleted = null;
}

function deleteReply(id) {
    const index = savedReplies.findIndex(function (item) { return item.id === id; });
    if (index === -1) return;

    const item = savedReplies[index];
    savedReplies.splice(index, 1);
    if (!persistSaved()) warnNotPersisted();
    lastDeleted = { item: item, index: index };

    if (openedId === id) closeDetail();
    renderSaved();
    syncSaveButton();

    const name = item.memo || item.reply.slice(0, 12) + "…";
    undoText.textContent = "'" + name + "' 답장을 삭제했어요. 실수였다면 되돌릴 수 있어요.";
    undoBar.hidden = false;
    document.querySelector("#btn-undo").focus(); // 11주차: 바로 되돌릴 수 있게 초점 이동
}

function undoDelete() {
    if (!lastDeleted) return;

    const index = Math.min(lastDeleted.index, savedReplies.length);
    savedReplies.splice(index, 0, lastDeleted.item);
    const restoredId = lastDeleted.item.id;
    if (!persistSaved()) warnNotPersisted();
    hideUndo();
    renderSaved();
    syncSaveButton();
    focusCardButton(restoredId); // 11주차: 복구된 카드로 초점 이동
}

// ---- 이벤트 연결 ----
saveButton.addEventListener("click", handleSave);

memoInput.addEventListener("input", function () {
    if (memoInput.value.trim().length <= MAX_MEMO) clearError(memoInput, memoError);
});

savedSearch.addEventListener("input", renderSaved);

// 10주차: 필터 버튼 - 선택 표시(aria-pressed)와 목록을 함께 갱신
function updateFilterButtons() {
    // 12주차: 비울 답장이 없으면 '보관함 모두 비우기' 비활성화
    clearAllButton.disabled = savedReplies.length === 0;
    clearAllButton.textContent = savedReplies.length === 0 ? "비울 답장 없음" : "보관함 모두 비우기 (" + savedReplies.length + "개)";
    if (savedReplies.length > 0) {
        savedNotice.textContent = "";
        savedNotice.className = "saved-notice";
    }
    filterButtons.forEach(function (button) {
        const value = button.dataset.filter;
        const count = value === "all"
            ? savedReplies.length
            : savedReplies.filter(function (item) { return item.relation === value; }).length;
        button.querySelector(".filter-count").textContent = count;
        const selected = value === currentFilter;
        button.setAttribute("aria-pressed", selected ? "true" : "false");
        button.classList.toggle("selected", selected);
    });
}

filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        currentFilter = button.dataset.filter;
        renderSaved();
    });
});

savedEmptyAction.addEventListener("click", function () {
    if (savedEmptyAction.dataset.action === "reset") {
        savedSearch.value = "";
        currentFilter = "all";
        renderSaved();
        savedSearch.focus();
    } else {
        document.querySelector("#consult").scrollIntoView({ behavior: scrollMode(), block: "start" });
    }
});

document.querySelector("#btn-detail-close").addEventListener("click", function () {
    const id = openedId;
    closeDetail();
    renderSaved();
    focusCardButton(id); // 11주차: 닫으면 원래 누른 카드로 초점 복귀
});

document.querySelector("#btn-detail-delete").addEventListener("click", function () {
    if (openedId !== null) deleteReply(openedId);
});

document.querySelector("#btn-detail-reuse").addEventListener("click", reuseReply);
document.querySelector("#btn-undo").addEventListener("click", undoDelete);

renderSaved();



// -----------------------------------------
// 9주차 (교수님 코멘트 반영): 답장 복사
// 추천 답장을 바로 메신저에 붙여넣을 수 있게 클립보드에 복사
// -----------------------------------------
function fallbackCopy(text) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    let ok = false;
    try {
        ok = document.execCommand("copy");
    } catch (e) {
        ok = false;
    }
    helper.remove();
    return ok;
}

function copyReply(text, feedbackEl) {
    const showResult = function (ok) {
        if (ok) {
            feedbackEl.textContent = "✓ 복사했어요! 메신저에 붙여넣어 보내 보세요.";
            feedbackEl.className = "copy-feedback success";
        } else {
            feedbackEl.textContent = "✗ 복사하지 못했어요. 답장 문장을 길게 눌러 직접 복사해 주세요.";
            feedbackEl.className = "copy-feedback error";
        }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
            .then(function () { showResult(true); })
            .catch(function () { showResult(fallbackCopy(text)); });
    } else {
        showResult(fallbackCopy(text));
    }
}

document.querySelector("#btn-copy-tab").addEventListener("click", function () {
    const situation = situationSelect.value;
    if (situation === "") return;
    copyReply(replies[situation].replace(/^"|"$/g, ""), document.querySelector("#copy-feedback-tab"));
});

document.querySelector("#btn-copy-result").addEventListener("click", function () {
    if (!currentResult) return;
    copyReply(currentResult.reply, document.querySelector("#copy-feedback-result"));
});

document.querySelector("#btn-copy-detail").addEventListener("click", function () {
    const item = findSaved(openedId);
    if (!item) return;
    copyReply(item.reply, document.querySelector("#copy-feedback-detail"));
});


// -----------------------------------------
// 9주차: Amor AI 소식 알림 신청 폼
// 입력 검증(입력 중 피드백) → 조건부 입력(문자 알림) → submit 처리(차단·신청 중·성공·실패)
// -----------------------------------------
const NOTIFY_KEY = "amor-notify-list";
const NAME_MIN = 2;
const NAME_MAX = 10;
const WISH_MAX = 100;

const topicLabels = {
    reply: "답장 추천 팁",
    analysis: "대화 분석 리포트 소식",
    coaching: "관계 코칭 콘텐츠",
    news: "새 기능 출시 소식"
};
const frequencyLabels = { weekly: "주 1회 모아서", instant: "새 소식이 있을 때마다" };

const notifyForm = document.querySelector("#notify-form");
const notifySubmit = document.querySelector("#notify-submit");
const notifyReset = document.querySelector("#notify-reset");
const formSummary = document.querySelector("#form-summary");
const submitStatus = document.querySelector("#submit-status");
const notifyDone = document.querySelector("#notify-done");

const smsCheck = document.querySelector("#notify-sms");
const smsArea = document.querySelector("#sms-area");
const phoneInput = document.querySelector("#notify-phone");

let isSubmitting = false;
let editingEmail = null;        // 신청 내용 수정 중이면 원래 이메일
let duplicateEmail = null;      // 실패(중복)로 표시 중인 이메일

// 브라우저 저장 (실패하면 제출 실패로 처리)
function loadNotifyList() {
    try {
        const data = JSON.parse(localStorage.getItem(NOTIFY_KEY));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function saveNotifyList(list) {
    localStorage.setItem(NOTIFY_KEY, JSON.stringify(list)); // 저장할 수 없으면 오류 발생 -> 실패 처리
}

function phoneDigits(value) {
    return value.replace(/\D/g, "");
}

function formatPhone(value) {
    const d = phoneDigits(value).slice(0, 11);
    if (d.length < 4) return d;
    if (d.length < 8) return d.slice(0, 3) + "-" + d.slice(3);
    if (d.length === 10) return d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
    return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
}

// 항목별 검사 규칙: ok(통과 여부), message(오류 문구), hint(입력 중 안내)
const fields = {
    name: {
        el: document.querySelector("#notify-name"),
        status: document.querySelector("#name-status"),
        label: "이름",
        check: function (value) {
            const length = value.trim().length;
            const count = length + " / " + NAME_MAX + "자";
            if (length === 0) return { ok: false, message: "이름 또는 닉네임을 입력해 주세요.", hint: count + " · " + NAME_MIN + "자 이상 입력하면 돼요" };
            if (length < NAME_MIN) return { ok: false, message: NAME_MIN + "자 이상 입력해 주세요. (지금 " + length + "자)", hint: count + " · " + (NAME_MIN - length) + "자 더 필요해요" };
            return { ok: true, okText: count + " · 사용할 수 있어요" };
        }
    },
    email: {
        el: document.querySelector("#notify-email"),
        status: document.querySelector("#email-status"),
        label: "이메일",
        check: function (value) {
            const email = value.trim();
            if (email === "") return { ok: false, message: "이메일 주소를 입력해 주세요.", hint: "" };
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
                return { ok: false, message: "이메일 형식이 아니에요. '@'와 '.'을 넣어 고쳐 주세요. 예) amor@email.com", hint: "아직 이메일 형식이 아니에요" };
            }
            if (duplicateEmail !== null && email.toLowerCase() === duplicateEmail) {
                return { ok: false, message: "이미 알림을 신청한 이메일이에요. 다른 주소를 입력해 주세요.", hint: "" };
            }
            return { ok: true, okText: "올바른 이메일 형식이에요" };
        }
    },
    topic: {
        el: document.querySelector("#notify-topic"),
        status: document.querySelector("#topic-status"),
        label: "받을 소식",
        check: function (value) {
            if (value === "") return { ok: false, message: "받고 싶은 소식을 하나 골라 주세요.", hint: "" };
            return { ok: true, okText: "'" + topicLabels[value] + "'을(를) 먼저 보내 드려요" };
        }
    },
    phone: {
        el: phoneInput,
        status: document.querySelector("#phone-status"),
        label: "휴대폰 번호",
        check: function (value) {
            const d = phoneDigits(value);
            if (d.length === 0) return { ok: false, message: "문자를 받을 휴대폰 번호를 입력해 주세요. 원하지 않으면 위 체크를 해제하세요.", hint: "" };
            if (!/^01[016789]\d{7,8}$/.test(d)) {
                return { ok: false, message: "휴대폰 번호를 확인해 주세요. 010으로 시작하는 10~11자리예요. (지금 " + d.length + "자리)", hint: d.length + "자리 입력 중 · 10~11자리가 필요해요" };
            }
            return { ok: true, okText: "문자 알림을 받을 수 있는 번호예요" };
        }
    },
    wish: {
        el: document.querySelector("#notify-wish"),
        status: document.querySelector("#wish-status"),
        label: "바라는 점",
        check: function (value) {
            const length = value.trim().length;
            const count = length + " / " + WISH_MAX + "자";
            if (length > WISH_MAX) return { ok: false, message: WISH_MAX + "자 이내로 줄여 주세요. (지금 " + length + "자, " + (length - WISH_MAX) + "자 초과)", hint: "" };
            return { ok: true, okText: count, quiet: length === 0 };
        }
    },
    agree: {
        el: document.querySelector("#notify-agree"),
        status: document.querySelector("#agree-status"),
        label: "동의",
        check: function () {
            if (!document.querySelector("#notify-agree").checked) return { ok: false, message: "알림을 보내려면 정보 저장에 동의해 주세요.", hint: "" };
            return { ok: true, okText: "동의했어요" };
        }
    }
};

Object.keys(fields).forEach(function (key) { fields[key].touched = false; });

// 화면에 상태 표시: 색과 함께 ✓/✗ 문구로도 구분
function setStatus(field, state, text) {
    field.status.textContent = text;
    field.status.className = "field-status " + state;
    field.el.classList.toggle("invalid", state === "error");
    field.el.classList.toggle("valid", state === "ok");
    field.el.setAttribute("aria-invalid", state === "error" ? "true" : "false");
}

// 한 항목 검사 + 표시. 오류는 한 번 건드렸거나(blur) 제출을 시도한 뒤부터 빨갛게 보여 줌
function renderField(key) {
    const field = fields[key];
    if (field.el.disabled) {
        setStatus(field, "", "");
        return true;
    }
    const value = field.el.type === "checkbox" ? "" : field.el.value;
    const result = field.check(value);

    if (result.ok) {
        if (result.quiet) setStatus(field, "", "");
        else setStatus(field, "ok", "✓ " + result.okText);
    } else if (field.touched) {
        setStatus(field, "error", "✗ " + result.message);
    } else {
        setStatus(field, result.hint ? "hint" : "", result.hint);
    }
    return result.ok;
}

function updateSummary() {
    if (formSummary.hidden) return;
    const invalid = Object.keys(fields).filter(function (key) {
        return !fields[key].el.disabled && !fields[key].check(fields[key].el.value || "").ok;
    });
    if (invalid.length === 0) {
        formSummary.hidden = true;
    } else {
        showSummary(invalid);
    }
}

function showSummary(invalidKeys) {
    const names = invalidKeys.map(function (key) { return fields[key].label; });
    formSummary.textContent = "확인이 필요한 항목이 " + invalidKeys.length + "개 있어요: " + names.join(", ") +
        ". 빨간 안내를 보고 고친 뒤 다시 신청해 주세요.";
    formSummary.hidden = false;
}

// 입력 중 피드백 연결
["name", "email", "phone", "wish"].forEach(function (key) {
    const field = fields[key];
    field.el.addEventListener("input", function () {
        if (key === "phone") {
            field.el.value = formatPhone(field.el.value);
        }
        if (key === "email" && duplicateEmail !== null && field.el.value.trim().toLowerCase() !== duplicateEmail) {
            duplicateEmail = null; // 주소를 고치면 중복 오류 해제
        }
        if (key === "wish" && field.el.value.trim().length > WISH_MAX) {
            field.touched = true; // 글자 수 초과는 입력 중에도 바로 알려 줌
        }
        renderField(key);
        updateSummary();
    });
    field.el.addEventListener("blur", function () {
        if (field.el.value.trim() !== "") field.touched = true;
        renderField(key);
    });
});

fields.topic.el.addEventListener("change", function () {
    fields.topic.touched = true;
    renderField("topic");
    updateSummary();
});

fields.agree.el.addEventListener("change", function () {
    fields.agree.touched = true;
    renderField("agree");
    updateSummary();
});

// 조건부 입력: 문자 알림 체크 → 휴대폰 번호 영역 표시 + 사용 가능 / 해제 → 숨김 + disabled
function updateSmsArea() {
    const on = smsCheck.checked;
    smsArea.hidden = !on;
    phoneInput.disabled = !on;
    smsCheck.setAttribute("aria-expanded", on ? "true" : "false");
    if (!on) fields.phone.touched = false;
    renderField("phone");
    updateSummary();
}

smsCheck.addEventListener("change", function () {
    updateSmsArea();
    if (smsCheck.checked) phoneInput.focus();
});

// 제출 중 / 끝 버튼 상태
function setSubmitting(on) {
    isSubmitting = on;
    notifySubmit.disabled = on;
    notifyReset.disabled = on;
    notifyForm.setAttribute("aria-busy", on ? "true" : "false");
    if (on) {
        notifySubmit.textContent = editingEmail ? "저장 중…" : "신청 중…";
    } else {
        notifySubmit.textContent = editingEmail ? "수정 내용 저장" : "알림 신청하기";
    }
}

function showSubmitStatus(text, type) {
    submitStatus.textContent = text;
    submitStatus.className = "submit-status " + type;
}

function collectForm() {
    return {
        name: fields.name.el.value.trim(),
        email: fields.email.el.value.trim(),
        topic: fields.topic.el.value,
        frequency: document.querySelector('input[name="frequency"]:checked').value,
        phone: smsCheck.checked ? formatPhone(phoneInput.value) : "",
        wish: fields.wish.el.value.trim(),
        savedAt: Date.now()
    };
}

// 저장 시도: 성공하면 기록, 실패하면 이유를 담은 오류를 던짐
function saveApplication(data) {
    const list = loadNotifyList();
    const email = data.email.toLowerCase();
    const original = editingEmail ? editingEmail.toLowerCase() : null;

    const taken = list.some(function (item) {
        return item.email.toLowerCase() === email && item.email.toLowerCase() !== original;
    });
    if (taken) {
        const error = new Error("duplicate");
        error.reason = "duplicate";
        throw error;
    }

    const next = list.filter(function (item) {
        return item.email.toLowerCase() !== original;
    });
    next.push(data);

    try {
        saveNotifyList(next);
    } catch (e) {
        const error = new Error("storage");
        error.reason = "storage";
        throw error;
    }
}

function showDone(data, wasEdit) {
    document.querySelector("#done-badge").textContent = wasEdit ? "✅ 신청 내용 수정 완료" : "✅ 알림 신청 완료";
    document.querySelector("#done-title").textContent =
        data.name + "님, " + (wasEdit ? "신청 내용을 수정했어요." : "알림 신청이 완료되었어요.");
    document.querySelector("#done-email").textContent = data.email;
    document.querySelector("#done-topic").textContent = topicLabels[data.topic];
    document.querySelector("#done-frequency").textContent = frequencyLabels[data.frequency];
    document.querySelector("#done-phone").textContent = data.phone ? data.phone + " 으로도 받아요" : "받지 않음";
    document.querySelector("#done-wish").textContent = data.wish || "없음";

    notifyForm.hidden = true;
    notifyDone.hidden = false;
    notifyDone.dataset.email = data.email;
}

// submit 이벤트
function handleNotifySubmit(event) {
    event.preventDefault();
    if (isSubmitting) return; // 중복 제출 방지

    // 1) 모든 항목 검사 (숨겨진 휴대폰 칸은 disabled라 제외)
    const invalid = [];
    Object.keys(fields).forEach(function (key) {
        fields[key].touched = true;
        if (!renderField(key)) invalid.push(key);
    });

    if (invalid.length > 0) {
        showSummary(invalid);
        showSubmitStatus("", "");
        fields[invalid[0]].el.focus();
        return; // 조건 미충족 → 제출 차단
    }
    formSummary.hidden = true;

    // 2) 신청 중: 진행 문구 + 버튼 비활성화
    const data = collectForm();
    const wasEdit = editingEmail !== null;
    setSubmitting(true);
    showSubmitStatus("⏳ " + (wasEdit ? "수정 내용을 저장하고 있어요…" : "알림 신청을 처리하고 있어요…"), "pending");

    setTimeout(function () {
        try {
            saveApplication(data);
        } catch (error) {
            // 3) 실패: 입력 내용은 그대로 두고 다시 시도할 수 있게
            setSubmitting(false);
            if (error.reason === "duplicate") {
                duplicateEmail = data.email.toLowerCase();
                fields.email.touched = true;
                renderField("email");
                fields.email.el.focus();
                showSubmitStatus("✗ 신청하지 못했어요. 이미 알림을 신청한 이메일이에요. 다른 주소로 고친 뒤 다시 신청해 주세요. (입력한 내용은 그대로 있어요)", "error");
            } else {
                showSubmitStatus("✗ 신청하지 못했어요. 이 브라우저에 저장할 수 없는 상태예요. 입력한 내용은 그대로 있으니 잠시 후 다시 시도해 주세요.", "error");
            }
            return;
        }

        // 4) 성공
        setSubmitting(false);
        showSubmitStatus("", "");
        showDone(data, wasEdit);
    }, 1200);
}

notifyForm.addEventListener("submit", handleNotifySubmit);

// 다시 작성 / 새로 신청: 입력값·안내 문구·버튼 상태·조건부 영역 모두 초기화
function afterReset() {
    editingEmail = null;
    duplicateEmail = null;
    Object.keys(fields).forEach(function (key) {
        fields[key].touched = false;
    });
    formSummary.hidden = true;
    showSubmitStatus("", "");
    setSubmitting(false);
    updateSmsArea();
    Object.keys(fields).forEach(renderField);
}

notifyForm.addEventListener("reset", function () {
    // reset 이벤트 직후 값이 비워지므로 다음 순간에 상태를 다시 그림
    setTimeout(afterReset, 0);
});

document.querySelector("#btn-notify-new").addEventListener("click", function () {
    notifyDone.hidden = true;
    notifyForm.hidden = false;
    notifyForm.reset();   // 값은 바로 비워지므로
    afterReset();         // 안내 문구·버튼·문자 영역도 바로 초기화
    fields.name.el.focus();
});

// 신청 내용 수정 (교수님 코멘트: 주소를 잘못 입력했을 때 다시 입력하는 경로)
document.querySelector("#btn-notify-edit").addEventListener("click", function () {
    editingEmail = notifyDone.dataset.email;
    duplicateEmail = null;
    notifyDone.hidden = true;
    notifyForm.hidden = false;
    setSubmitting(false);
    showSubmitStatus("✏️ 신청 내용을 수정하고 있어요. 고친 뒤 '수정 내용 저장'을 눌러 주세요.", "info");
    Object.keys(fields).forEach(renderField);
    fields.email.el.focus();
    fields.email.el.select();
});

updateSmsArea();
Object.keys(fields).forEach(renderField);



// -----------------------------------------
// 10주차: 주요 메뉴 - 현재 위치 표시 + 모바일 메뉴
// -----------------------------------------
const siteHeader = document.querySelector("#site-header");
const menuToggle = document.querySelector("#menu-toggle");
const menuToggleText = menuToggle.querySelector(".menu-toggle-text");
const menuIcon = menuToggle.querySelector(".menu-icon");
const menuLinks = document.querySelectorAll(".menu a");
const mobileQuery = window.matchMedia("(max-width: 768px)");

// 메뉴가 가리키는 영역들 (페이지 위에서부터 순서대로)
const menuTargets = Array.prototype.map.call(menuLinks, function (link) {
    return { link: link, section: document.querySelector(link.getAttribute("href")) };
});

// 현재 메뉴 표시: 강조 클래스 + aria-current는 한 메뉴에만
function setCurrentMenu(id) {
    menuTargets.forEach(function (target) {
        const isCurrent = target.section.id === id;
        target.link.classList.toggle("current", isCurrent);
        if (isCurrent) {
            target.link.setAttribute("aria-current", "location");
        } else {
            target.link.removeAttribute("aria-current");
        }
    });
}

// 실제 스크롤 위치로 지금 보고 있는 영역 계산
// (메뉴 아래 기준선을 지난 마지막 영역, 페이지 맨 아래면 마지막 메뉴)
function findCurrentSection() {
    const line = siteHeader.getBoundingClientRect().bottom + 24;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) return menuTargets[menuTargets.length - 1].section.id;

    let current = menuTargets[0].section.id;
    menuTargets.forEach(function (target) {
        if (target.section.getBoundingClientRect().top <= line) {
            current = target.section.id;
        }
    });
    return current;
}

let spyFrame = null;
function updateCurrentMenu() {
    if (spyFrame !== null) return;
    spyFrame = requestAnimationFrame(function () {
        spyFrame = null;
        setCurrentMenu(findCurrentSection());
    });
}

// 고정 메뉴 높이만큼 이동 위치 여유 주기 (CSS 변수 --header-height)
function updateHeaderHeight() {
    const bar = siteHeader.querySelector(".header-bar");
    const height = mobileQuery.matches ? bar.offsetHeight + 16 : siteHeader.offsetHeight;
    document.documentElement.style.setProperty("--header-height", height + "px");
}

window.addEventListener("scroll", updateCurrentMenu, { passive: true });
window.addEventListener("resize", function () {
    updateHeaderHeight();
    updateCurrentMenu();
});
// 뒤로 가기·앞으로 가기로 주소의 #이 바뀌면 이동한 위치 기준으로 다시 계산
window.addEventListener("hashchange", updateCurrentMenu);
window.addEventListener("popstate", updateCurrentMenu);
// 새로고침 후 브라우저가 스크롤 위치를 되돌린 다음에도 다시 계산
window.addEventListener("load", function () {
    updateCurrentMenu();
    setTimeout(updateCurrentMenu, 100);
});

// 모바일 메뉴 열기·닫기: 실제 표시 상태 + 버튼 문구 + aria-expanded를 함께 변경
function setMenuOpen(open) {
    siteHeader.classList.toggle("menu-open", open);
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    menuToggleText.textContent = open ? "메뉴 닫기" : "메뉴 열기";
    menuIcon.textContent = open ? "✕" : "☰";
}

menuToggle.addEventListener("click", function () {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    setMenuOpen(open);
    if (open) menuLinks[0].focus();
});

// 목적지를 고르면 현재 메뉴를 바로 표시하고, 모바일에서는 메뉴 닫기
menuLinks.forEach(function (link) {
    link.addEventListener("click", function () {
        setCurrentMenu(link.getAttribute("href").slice(1));
        if (mobileQuery.matches) setMenuOpen(false);
        setTimeout(updateCurrentMenu, 50);
    });
});

// Esc로 닫기
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuToggle.focus();
    }
});

// 넓은 화면으로 바뀌면 모바일 메뉴 상태 초기화 (넓은 화면은 항상 메뉴 표시)
mobileQuery.addEventListener("change", function () {
    setMenuOpen(false);
    updateCurrentMenu();
});

setMenuOpen(false);
updateHeaderHeight();
setCurrentMenu(findCurrentSection());



// -----------------------------------------
// 12주차: 컴포넌트를 서비스에 적용
// -----------------------------------------

// 아코디언 적용: 이용 방법 > 자주 묻는 질문
const faqStatus = document.querySelector("#faq-status");
const faqToggleAll = document.querySelector("#faq-toggle-all");

const faqAccordion = initAccordion(document.querySelector("#faq"), {
    onChange: function (openCount, total) {
        // 현재 상태를 문구로 표시하고, '모두 펼치기/접기' 버튼 이름도 상태에 맞춤
        faqStatus.textContent = "질문 " + total + "개 중 " + openCount + "개 펼쳐짐";
        const allOpen = openCount === total;
        faqToggleAll.textContent = allOpen ? "모두 접기" : "모두 펼치기";
        faqToggleAll.setAttribute("aria-expanded", allOpen ? "true" : "false");
    }
});

faqToggleAll.addEventListener("click", function () {
    faqAccordion.setAll(faqAccordion.countOpen() !== faqAccordion.total);
});


// 모달 적용 ①: 개인정보 저장 안내 → '동의하고 닫기'를 누르면 동의 체크
const privacyModal = document.querySelector("#privacy-modal");
const agreeCheckbox = document.querySelector("#notify-agree");

document.querySelector("#privacy-agree").addEventListener("click", function () {
    agreeCheckbox.checked = true;
    agreeCheckbox.dispatchEvent(new Event("change")); // 9주차 검사 로직에 '동의함' 반영
    closeModal(privacyModal, agreeCheckbox);           // 닫은 뒤 체크박스로 초점 이동
});


// 모달 적용 ②: 보관함 모두 비우기 확인
const clearModal = document.querySelector("#clear-modal");
clearModal.dataset.fallbackFocus = "#saved-title";
document.querySelector("#saved-title").setAttribute("tabindex", "-1");

clearModal.addEventListener("modal:open", function () {
    document.querySelector("#clear-count").textContent = savedReplies.length; // 열 때마다 최신 개수 표시
});

document.querySelector("#clear-confirm").addEventListener("click", function () {
    const removed = savedReplies.length;
    savedReplies = [];
    if (!persistSaved()) warnNotPersisted();
    hideUndo();
    closeDetail();
    currentFilter = "all";
    savedSearch.value = "";
    renderSaved();
    syncSaveButton();
    savedNotice.textContent = "🗑 저장한 답장 " + removed + "개를 모두 삭제했어요.";
    closeModal(clearModal, document.querySelector("#saved-title")); // 버튼이 비활성화되므로 보관함 제목으로 초점
});



// -----------------------------------------
// 13주차: 작성 상태 복구 (새로고침해도 상담을 이어서 하기)
// - 저장 위치: sessionStorage → 같은 탭에서만 유지, 탭을 닫으면 자동 삭제
// - 저장 내용: 진행 단계, 닉네임, 고민, 관계 상황, 답장 톤, 메모
// - 삭제 시점: '다시 상담하기'·'처음부터 다시 하기', 보관함에 최종 저장 성공
// -----------------------------------------
var DRAFT_KEY = "amor-consult-draft"; // var: 위쪽 7주차 코드에서 먼저 불려도 오류가 나지 않도록
var stepLabels = { 1: "시작", 2: "입력", 3: "선택", 4: "확인", 5: "완료" };
var draftReady = false; // 페이지 준비가 끝나기 전에는 임시 저장하지 않음

function currentStep() {
    const panel = document.querySelector(".step-panel.active");
    return panel ? Number(panel.dataset.step) : 1;
}

function setDraftStatus(text, type) {
    const status = document.querySelector("#draft-status");
    status.textContent = text;
    status.className = "draft-status" + (type ? " " + type : "");
}

function readDraft() {
    try {
        return JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    } catch (e) {
        return null;
    }
}

function saveDraft() {
    if (!draftReady) return;
    const draft = {
        step: currentStep(),
        nickname: nicknameInput.value,
        concern: concernInput.value,
        relation: getSelectedRelation(),
        tone: toneSelect.value,
        memo: memoInput.disabled ? "" : memoInput.value,
        time: Date.now()
    };
    const empty = !draft.nickname.trim() && !draft.concern.trim() && !draft.relation && !draft.tone;
    if (draft.step === 1 && empty) {
        clearDraft(); // 아무것도 안 쓴 시작 화면은 저장할 필요 없음
        return;
    }
    try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        const t = new Date(draft.time);
        const hhmm = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
        setDraftStatus("✓ 작성 중인 내용이 이 탭에 임시 저장됐어요 (" + hhmm + ")", "saved");
    } catch (e) {
        setDraftStatus("⚠ 이 브라우저 설정에서는 임시 저장을 할 수 없어요. 새로고침하면 작성 내용이 사라질 수 있어요.", "warn");
    }
}

function clearDraft() {
    try {
        sessionStorage.removeItem(DRAFT_KEY);
    } catch (e) {
        // 저장소를 쓸 수 없는 환경이면 지울 것도 없음
    }
    document.querySelector("#restore-notice").hidden = true;
    setDraftStatus("", "");
}

// 새로고침 후: 임시 저장값으로 입력·선택·단계·화면을 되살림
function restoreDraft() {
    const draft = readDraft();
    if (!draft) return;

    nicknameInput.value = draft.nickname || "";
    concernInput.value = draft.concern || "";
    relationInputs.forEach(function (input) {
        input.checked = input.value === draft.relation;
    });
    toneSelect.value = toneLabels[draft.tone] ? draft.tone : "";
    updateConcernCount();

    // 저장된 단계가 값과 맞지 않으면 고쳐야 할 단계로 되돌림
    let step = Number(draft.step) || 1;
    const inputOk = nicknameInput.value.trim() !== "" && concernInput.value.trim().length >= MIN_CONCERN;
    const choiceOk = relationLabels[getSelectedRelation()] && toneSelect.value !== "";
    if (step >= 3 && !inputOk) step = 2;
    if (step >= 4 && !choiceOk) step = 3;
    if (step < 2 && (nicknameInput.value || concernInput.value)) step = 2;

    if (step === 4) fillSummary();
    if (step === 5) {
        showResult();                       // 추천 답장 화면 다시 만들기
        if (!memoInput.disabled) memoInput.value = draft.memo || "";
    }
    goToStep(step, false);

    document.querySelector("#restore-text").textContent =
        "↩ 새로고침 전에 작성하던 상담을 불러왔어요. 입력한 내용을 그대로 두었으니 '" +
        stepLabels[step] + "' 단계부터 이어서 하면 돼요.";
    document.querySelector("#restore-notice").hidden = false;
}

// 입력·선택할 때마다 임시 저장
nicknameInput.addEventListener("input", saveDraft);
concernInput.addEventListener("input", saveDraft);
memoInput.addEventListener("input", saveDraft);
toneSelect.addEventListener("change", saveDraft);
relationInputs.forEach(function (input) {
    input.addEventListener("change", saveDraft);
});

document.querySelector("#btn-restore-continue").addEventListener("click", function () {
    document.querySelector("#restore-notice").hidden = true;
    const title = document.querySelector(".step-panel.active .step-title");
    if (title) title.focus();
});

document.querySelector("#btn-restore-reset").addEventListener("click", function () {
    resetConsult(); // 입력값·오류·단계 초기화 + 임시값 삭제
});

draftReady = true;
restoreDraft();



// -----------------------------------------
// 14주차: 사용성 개선
// -----------------------------------------

// ① 첫 화면 "AI 답장 상담 시작하기": 상담 영역으로 이동하면서 바로 입력 단계를 열어 줌
//    (작성 중인 상담이 있으면 그 단계 그대로 두고 제목으로 초점만 옮김)
document.querySelector("#hero-start").addEventListener("click", function () {
    setTimeout(function () {
        if (currentStep() === 1) {
            goToStep(2, false);
            nicknameInput.focus();
        } else {
            const title = document.querySelector(".step-panel.active .step-title");
            if (title) title.focus();
        }
    }, 0);
});

// ② 완료 화면의 "왜 이 답장일까요?"를 12주차 아코디언 컴포넌트로 접어 두기
initAccordion(document.querySelector("#reply-why"));



// -----------------------------------------
// 기말: 저장한 뒤 다음 행동 - 방금 저장한 답장을 보관함에서 바로 열기
// (전에는 저장 후 "다시 상담하기"만 있고, 저장한 답장을 보려면 직접 스크롤해서 찾아야 했음)
// -----------------------------------------
document.querySelector("#btn-go-saved").addEventListener("click", function () {
    if (!currentResult) return;
    const item = savedReplies.find(function (saved) {
        return saved.reply === currentResult.reply && saved.concern === currentResult.concern;
    });
    if (!item) return;
    // 필터·검색 때문에 안 보이는 일이 없도록 전체 목록으로 되돌린 뒤 열기
    currentFilter = "all";
    savedSearch.value = "";
    openDetail(item.id); // 상세를 열고 그 위치로 이동, 상세 제목으로 초점
});
