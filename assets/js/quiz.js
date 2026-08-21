/* ==========================================================================
   quiz.js — tiny client-side quiz engine
   No backend, no storage. Everything lives in the current page only.

   Usage:
     initQuiz({
       mount: '#quiz',
       questions: [
         {
           level: 'Concept',                 // optional badge
           q:     'Question text',
           code:  '<span class="k">class</span> A {}',   // optional, HTML allowed
           options: ['A text', 'B text', 'C text', 'D text'],
           answer: 1,                        // index of the correct option
           why:   'Explanation in simple English.',
           review: { label: 'SRP → What is SRP?', href: 'srp.html#what-is-it' } // optional
         }
       ]
     });
   ========================================================================== */

(function () {
  'use strict';

  var KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function band(pct) {
    if (pct >= 90) return { cls: 'lvl-excellent', name: 'Excellent', msg: 'You have a strong understanding of this topic. Move on to the next one.' };
    if (pct >= 75) return { cls: 'lvl-good', name: 'Good', msg: 'You understand the main idea. Re-read the sections behind the questions you missed.' };
    if (pct >= 60) return { cls: 'lvl-revise', name: 'Needs Revision', msg: 'The basics are there, but a few important points are shaky. Go through Quick Revision again.' };
    return { cls: 'lvl-again', name: 'Review the Topic Again', msg: 'Read the topic from the start. Focus on the bad-design and improved-design sections.' };
  }

  // Options are shuffled on every attempt, so the correct answer is never
  // predictable from its position. Questions whose option text refers to a
  // labelled code block (A, B, C, D) opt out with fixedOrder: true.
  function shuffleOptions(qd) {
    if (qd.fixedOrder) return qd;

    var pairs = qd.options.map(function (text, i) {
      return { text: text, correct: i === qd.answer };
    });
    for (var i = pairs.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp;
    }

    var shuffled = Object.create(Object.getPrototypeOf(qd));
    Object.keys(qd).forEach(function (k) { shuffled[k] = qd[k]; });
    shuffled.options = pairs.map(function (p) { return p.text; });
    shuffled.answer = pairs.findIndex(function (p) { return p.correct; });
    return shuffled;
  }

  window.initQuiz = function (config) {
    var root = document.querySelector(config.mount);
    if (!root) return;

    var source = config.questions || [];
    var questions = source.map(shuffleOptions);
    var total = questions.length;
    var picked = new Array(total).fill(null);   // what the user selected
    var locked = new Array(total).fill(false);  // question submitted?

    /* ---------- sticky progress header ---------- */
    var head = el('div', 'quiz-head');
    var progressText = el('span', 'quiz-progress-text', 'Answered <b>0</b> / ' + total);
    var bar = el('div', 'quiz-bar');
    var fill = el('i');
    bar.appendChild(fill);
    var headBtn = el('button', 'btn', 'Show Result');
    headBtn.type = 'button';
    headBtn.disabled = true;
    head.appendChild(progressText);
    head.appendChild(bar);
    head.appendChild(headBtn);
    root.appendChild(head);

    var list = el('div', 'quiz-list');
    root.appendChild(list);

    /* ---------- bottom actions ---------- */
    var actions = el('div', 'quiz-actions');
    var finishBtn = el('button', 'btn', 'Show Result');
    finishBtn.type = 'button';
    finishBtn.disabled = true;
    var resetBtn = el('button', 'btn ghost', 'Restart Test');
    resetBtn.type = 'button';
    actions.appendChild(finishBtn);
    actions.appendChild(resetBtn);
    root.appendChild(actions);

    var hint = el('p', 'quiz-hint', 'Answer every question to unlock your result.');
    root.appendChild(hint);

    // The result + review can live in a different section of the page
    // (section 21 of the topic template). Falls back to the quiz itself.
    var outBox = config.reviewMount ? document.querySelector(config.reviewMount) : null;
    if (!outBox) outBox = root;
    var resultBox = el('div');
    outBox.appendChild(resultBox);
    var reviewBox = el('div', 'review');
    outBox.appendChild(reviewBox);

    /* ---------- build one question ---------- */
    function buildQuestion(qd, i) {
      var card = el('article', 'q');
      card.id = 'q' + (i + 1);

      var qhead = el('div', 'q-head');
      qhead.appendChild(el('span', 'q-num', 'Question ' + (i + 1)));
      if (qd.level) qhead.appendChild(el('span', 'q-level', qd.level));
      card.appendChild(qhead);

      card.appendChild(el('p', 'q-text', qd.q));

      if (qd.code) {
        var pre = el('pre');
        pre.appendChild(el('code', null, qd.code));
        card.appendChild(pre);
      }

      var opts = el('div', 'q-opts');
      qd.options.forEach(function (text, oi) {
        var label = el('label', 'opt');
        var input = document.createElement('input');
        input.type = 'radio';
        input.name = 'quiz-q' + i;
        input.value = String(oi);
        label.appendChild(input);
        label.appendChild(el('span', 'opt-key', KEYS[oi] + '.'));
        label.appendChild(el('span', 'opt-text', text));
        input.addEventListener('change', function () {
          if (locked[i]) return;
          picked[i] = oi;
          Array.prototype.forEach.call(opts.children, function (c) { c.classList.remove('chosen'); });
          label.classList.add('chosen');
          submit.disabled = false;
        });
        opts.appendChild(label);
      });
      card.appendChild(opts);

      var submit = el('button', 'btn', 'Submit Answer');
      submit.type = 'button';
      submit.disabled = true;
      card.appendChild(submit);

      var feedback = el('div', 'q-feedback');
      feedback.hidden = true;
      card.appendChild(feedback);

      submit.addEventListener('click', function () {
        if (locked[i] || picked[i] === null) return;
        locked[i] = true;
        card.classList.add('locked');

        var correct = picked[i] === qd.answer;
        card.classList.add(correct ? 'answered-right' : 'answered-wrong');

        Array.prototype.forEach.call(opts.children, function (c, oi) {
          c.querySelector('input').disabled = true;
          c.classList.remove('chosen');
          if (oi === qd.answer) c.classList.add('is-correct');
          else if (oi === picked[i]) c.classList.add('is-wrong');
        });

        feedback.className = 'q-feedback ' + (correct ? 'right' : 'wrong');
        var html =
          '<span class="q-verdict">' + (correct ? '✓ Correct' : '✗ Incorrect') + '</span>' +
          '<p><b>Correct answer: ' + KEYS[qd.answer] + '.</b> ' + qd.options[qd.answer] + '</p>' +
          '<p><b>Explanation:</b> ' + qd.why + '</p>';
        if (!correct && qd.review) {
          html += '<p class="q-review-link">Review: <a href="' + qd.review.href + '">→ ' + qd.review.label + '</a></p>';
        }
        feedback.innerHTML = html;
        feedback.hidden = false;

        submit.remove();
        refreshProgress();
      });

      return card;
    }

    function refreshProgress() {
      var done = locked.filter(Boolean).length;
      progressText.innerHTML = 'Answered <b>' + done + '</b> / ' + total;
      fill.style.width = (total ? (done / total) * 100 : 0) + '%';
      var ready = done === total;
      headBtn.disabled = !ready;
      finishBtn.disabled = !ready;
      hint.textContent = ready
        ? 'All questions answered. Show your result and review the explanations.'
        : 'Answer every question to unlock your result. ' + (total - done) + ' left.';
    }

    // "your result will appear here" note in section 21 — hidden once results exist
    function placeholder(hide) {
      var ph = document.querySelector('[data-quiz-placeholder]');
      if (ph) ph.hidden = hide;
    }

    function render() {
      placeholder(false);
      list.innerHTML = '';
      questions.forEach(function (qd, i) { list.appendChild(buildQuestion(qd, i)); });
      resultBox.innerHTML = '';
      reviewBox.innerHTML = '';
      refreshProgress();
    }

    /* ---------- result + review ---------- */
    function showResult() {
      var score = 0;
      questions.forEach(function (qd, i) { if (picked[i] === qd.answer) score++; });
      var pct = total ? Math.round((score / total) * 100) : 0;
      var b = band(pct);

      resultBox.innerHTML =
        '<div class="result ' + b.cls + '" id="quiz-result">' +
          '<h3>Your Result</h3>' +
          '<div class="score">' + score + ' / ' + total + '</div>' +
          '<div class="pct">' + pct + '%</div>' +
          '<div class="band">' + b.name + '</div>' +
          '<p class="band-msg">' + b.msg + '</p>' +
        '</div>';

      var html = '<h3 style="margin-top:30px">Review Answers</h3>';
      questions.forEach(function (qd, i) {
        var correct = picked[i] === qd.answer;
        html +=
          '<div class="review-item ' + (correct ? 'right' : 'wrong') + '">' +
            '<span class="q-num">Question ' + (i + 1) + '</span>' +
            '<p class="rq">' + qd.q + '</p>' +
            '<p class="review-line"><span class="lbl">Your answer:</span> ' +
              (picked[i] === null ? '— not answered' : KEYS[picked[i]] + '. ' + qd.options[picked[i]]) + '</p>' +
            '<p class="review-line"><span class="lbl">Correct answer:</span> ' + KEYS[qd.answer] + '. ' + qd.options[qd.answer] + '</p>' +
            '<p class="review-verdict">' + (correct ? '✓ Correct' : '✗ Incorrect') + '</p>' +
            '<p class="review-expl">' + qd.why + '</p>' +
            (!correct && qd.review
              ? '<p class="q-review-link">You got this wrong. Review: <a href="' + qd.review.href + '">→ ' + qd.review.label + '</a></p>'
              : '') +
          '</div>';
      });
      reviewBox.innerHTML = html;

      placeholder(true);

      var target = document.getElementById('quiz-result');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    headBtn.addEventListener('click', showResult);
    finishBtn.addEventListener('click', showResult);
    resetBtn.addEventListener('click', function () {
      picked = new Array(total).fill(null);
      locked = new Array(total).fill(false);
      questions = source.map(shuffleOptions);   // fresh option order each attempt
      render();
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    render();
  };
})();
