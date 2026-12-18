/* ===== ระบบ ===== */
const $ = s => document.querySelector(s);
const L = (k, d) => {
    try {
        const v = JSON.parse(localStorage.getItem(k));
        return v == null ? d : v;
    } catch (e) {
        return d;
    }
};
const W = (k, v) => {
    try {
        localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { }
};
const APP_BASE_URL = new URL('.', document.currentScript.src);

// ผูกพื้นที่เก็บข้อมูลเข้ากับชื่อผู้เรียนอัตโนมัติ
const getUser = () => (L('geo_user', '') || '').trim();
/* ===== บันทึกกิจกรรมลง Google Sheet (ไม่บังคับ) =====
   วางลิงก์ Web app (ลงท้ายด้วย /exec) ของ Apps Script ที่ LOG_URL  ถ้าเว้นว่างไว้ = ไม่บันทึก */
const LOG_URL = 'https://script.google.com/macros/s/AKfycbyUzJDIyEeoiRRkC5TeyKp56O30iCXpfUyuVZkgryjbheEVXkmne59dkwh8m8i9aE3jhA/exec';
const logEv = (ev, extra) => {
    if (!LOG_URL) return;
    try {
        fetch(LOG_URL, {
            method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(Object.assign({ ev, name: getUser() }, extra || {}))
        });
    } catch (e) { }
};
const uk = key => 'geo_u_' + (getUser().toLowerCase() || 'guest') + '_' + key;

let done = L(uk('done'), {}), tm, q, cur = {}, inq = 0;
const K = Object.keys(C);
const RANK = ['นักสำรวจ', 'นักทำแผนที่', 'นักภูมิศาสตร์', 'Geo-Olympian'];

const getLessons = k => {
    const c = C[k];
    if (Array.isArray(c.chapters)) {
        const list = [];
        c.chapters.forEach((ch, ci) => {
            (ch.lessons || []).forEach((l, li) => {
                list.push({
                    ...l,
                    ci,
                    li,
                    chTitle: ch.title || 'บทที่ ' + (ci + 1),
                    quiz: ch.quiz || []
                });
            });
        });
        return list;
    }
    return (c.lessons || []).map((l, i) => ({
        ...l,
        ci: 0,
        li: i,
        chTitle: c.name,
        quiz: c.quiz || []
    }));
};

const quizCount = k => {
    const c = C[k];
    const chapters = Array.isArray(c.chapters) ? c.chapters : c.quizChapters;
    if (Array.isArray(chapters)) {
        return chapters.reduce((s, ch) => s + (ch.quiz ? ch.quiz.length : 0), 0);
    }
    return c.quiz ? c.quiz.length : 0;
};

const getQuizSet = (k, ci = null) => {
    const c = C[k];
    const chapters = Array.isArray(c.chapters) ? c.chapters : c.quizChapters;
    if (Array.isArray(chapters)) {
        if (ci != null && chapters[ci]) {
            return {
                list: chapters[ci].quiz || [],
                label: chapters[ci].title || 'บทที่ ' + (ci + 1),
                ci
            };
        }
        return {
            list: chapters.flatMap(ch => ch.quiz || []),
            label: 'รวมทุกบท · ' + c.name,
            ci: null
        };
    }
    return { list: c.quiz || [], label: c.name, ci: null };
};

const pct = k => {
    const ls = getLessons(k);
    return ls.length ? Math.round((done[k] || []).length / ls.length * 100) : 0;
};
const total = () => {
    let a = 0, b = 0;
    for (const k in C) {
        a += (done[k] || []).length;
        b += getLessons(k).length;
    }
    return b ? Math.round(a / b * 100) : 0;
};
const rank = () => {
    const t = total();
    return RANK[t >= 100 ? 3 : t >= 50 ? 2 : t >= 25 ? 1 : 0];
};
const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const sb = p => '<div class=sbw><div class=sb><i style="width:' + p + '%"></i></div><div class=sbl><span>0</span><span>25</span><span>50</span><span>75</span><span>100%</span></div></div>';
const app = h => {
    clearInterval(tm);
    inq = 0;
    $('#app').innerHTML = h;
    scrollTo(0, 0);
    const u = getUser();
    $('#hr').innerHTML = L('geo_ok', 0)
        ? (u ? '<span style="margin-right:8px">👤 ' + u + '</span>' : '') + '<span class=tag>' + rank() + '</span> เรียนแล้ว <b>' + total() + '%</b>'
        : '';
};

onmousemove = e => {
    const la = 90 - e.clientY / innerHeight * 180;
    const lo = e.clientX / innerWidth * 360 - 180;
    $('#co').innerHTML = 'φ ' + Math.abs(la).toFixed(2) + '°' + (la < 0 ? 'S' : 'N') + ' &nbsp; λ ' + Math.abs(lo).toFixed(2) + '°' + (lo < 0 ? 'W' : 'E');
};

onkeydown = e => {
    if (!inq) return;
    if (e.key >= '1' && e.key <= '4') pk(+e.key - 1);
    if (e.key == 'Enter') {
        const b = $('#nb');
        b && b.click();
    }
};

const globe = '<svg class=globe viewBox="0 0 120 120"><defs><clipPath id=gc><circle cx=60 cy=60 r=56 /></clipPath></defs><circle cx=60 cy=60 r=56 fill="#e6f0ff" stroke="#0f2a5c" stroke-width=2.5 /><g clip-path="url(#gc)" fill=none stroke="#1e5bd8" stroke-width=1.2><path d="M0 30H120M0 45H120M0 60H120M0 75H120M0 90H120" /><ellipse class=m cx=60 cy=60 rx=56 ry=56 /><ellipse class=m style="animation-delay:-1.5s" cx=60 cy=60 rx=56 ry=56 /><ellipse class=m style="animation-delay:-3s" cx=60 cy=60 rx=56 ry=56 /><ellipse class=m style="animation-delay:-4.5s" cx=60 cy=60 rx=56 ry=56 /><path d="M38 28c12-8 26-2 26 9s-9 11-7 21-14 16-21 5-6-27 2-35z" fill="#ffe27a" stroke="#0f2a5c" stroke-width=1.5 /></g></svg>';
const cont = '<svg class=cont viewBox="0 0 400 400" fill=none stroke="#c9a400" stroke-width=1.5>' + [190, 165, 140, 115, 90, 65, 40].map((r, i) => '<ellipse cx=200 cy=200 rx=' + (r * 1.15) + ' ry=' + (r * 0.8) + ' transform="rotate(' + (-20 + i * 4) + ' 200 200)" />').join('') + '</svg>';

function gate() {
    app('<div class=card style="text-align:center;max-width:460px;margin:40px auto"><div class=fig style="display:inline-block">ACCESS</div><h1 style="font-size:30px">เข้าสู่บทเรียน</h1><p>กรอกชื่อผู้เรียน และรหัสผ่านคอร์ส</p>' +
        '<input id=un class=sr placeholder="ชื่อเล่น หรือ รหัสนักเรียน" style="max-width:320px;margin-bottom:10px;text-align:center;font-size:18px" autocomplete=off autofocus>' +
        '<input id=cd placeholder="รหัสผ่านคอร์ส" autocomplete=off>' +
        '<div class=msg id=ms></div>' +
        '<button class=btn onclick="chk()">เข้าเรียน</button>' +
        (DEMO ? '<p><button class="btn ghost" onclick="demoIn()">ดูตัวอย่างระบบ (Demo)</button></p>' : '') +
        '</div>');
    $('#un').onkeydown = e => { if (e.key === 'Enter') $('#cd').focus(); };
    $('#cd').onkeydown = e => { if (e.key === 'Enter') chk(); };
}

function demoIn() {
    const name = $('#un').value.trim() || 'Demo';
    W('geo_user', name);
    W('geo_ok', 1);
    done = L(uk('done'), {});
    home();
}

function chk() {
    const name = $('#un').value.trim();
    const code = $('#cd').value.trim().toLowerCase();
    if (!name) {
        $('#ms').textContent = 'กรุณากรอกชื่อผู้เรียนก่อนเข้าเรียน';
        $('#un').focus();
        return;
    }
    if (code === COURSE_CODE.toLowerCase()) {
        W('geo_user', name);
        W('geo_ok', 1);
        done = L(uk('done'), {});
        logEv('login');
        home();
    } else {
        $('#ms').textContent = 'รหัสผ่านคอร์สไม่ถูกต้อง ลองใหม่อีกครั้ง';
    }
}

function logout() {
    W('geo_ok', 0);
    W('geo_user', '');
    done = {};
    gate();
}

function home() {
    done = L(uk('done'), {});
    const t = total(), ls = L(uk('last'), null);
    app('<section class=hero>' + cont + '<div><div class=fig>Course · Geography Olympiad</div><h1>เตรียมสอบ สอวน.<br>ภูมิศาสตร์</h1><p>สวัสดี <b>' + (getUser() || 'ผู้เรียน') + '</b> · เรียนตามลำดับ 3 ส่วน ดูคลิปทีละบท ทำข้อสอบรายบท และทบทวนศัพท์ในที่เดียว</p><div style="font-size:15px">ความคืบหน้ารวม <b id=tp data-v=' + t + ' style="font-size:30px;color:var(--blue)">0</b><b>%</b></div>' + sb(t) + '<div class=row>' + (ls ? '<button class=btn onclick="course(\'' + ls.k + '\',' + ls.i + ')">▶ เรียนต่อ : ' + (getLessons(ls.k)[ls.i] ? getLessons(ls.k)[ls.i].t : '') + '</button>' : '') + '<button class="btn ghost" onclick="logout()">เปลี่ยนผู้เรียน / ออกจากระบบ</button></div></div>' + globe + '</section><div class=fig style="margin-top:30px">§ เลือก Part ที่ต้องการเรียน</div><div class=grid>' +
        K.map((k, n) => {
            const allL = getLessons(k);
            const chN = Array.isArray(C[k].chapters) ? ' · ' + C[k].chapters.length + ' บท' : '';
            const downloadFile = { phys: 'physical.zip', human: 'human.zip', tech: 'technics.zip' }[k];
            return '<div class="card sheet"><div class=sh><span>SHEET 0' + (n + 1) + '</span><span>' + C[k].en + '</span></div><div class=ic>' + C[k].ic + '</div><h2>' + C[k].name + '</h2><div class=sub>' + allL.length + ' คลิป' + chN + ' · ' + quizCount(k) + ' ข้อสอบ · ' + (C[k].vocab || []).length + ' ศัพท์</div>' + sb(pct(k)) + '<div class=row><button class=btn onclick="course(\'' + k + '\',' + Math.min((done[k] || []).length, Math.max(allL.length - 1, 0)) + ')">เข้าเรียน</button><button class="btn alt" onclick="vocab(\'' + k + '\')">คำศัพท์</button><a class="btn alt" style="text-decoration:none" href="' + new URL('downloads/' + downloadFile, APP_BASE_URL).href + '" download>ดาวน์โหลดไฟล์เรียนกดที่นี่</a></div></div>';
        }).join('') + '</div>');
    const e = $('#tp');
    let n = 0;
    const iv = setInterval(() => {
        n += Math.ceil(t / 25) || 1;
        if (n >= t) {
            n = t;
            clearInterval(iv);
        }
        e.textContent = n;
    }, 35);
}

function course(k, i) {
    const allL = getLessons(k);
    i = Math.max(0, Math.min(i, allL.length - 1));
    cur = { k, i };
    W(uk('last'), { k, i });
    const c = C[k], l = allL[i], d = done[k] || [], pi = K.indexOf(k) + 1, last = i == allL.length - 1;
    const v = (!l.yt || l.yt.startsWith('VIDEO'))
        ? '<div class=ph>ยังไม่ได้ใส่รหัสวิดีโอ YouTube<br>(แก้ที่ช่อง yt ในไฟล์ data.js)</div>'
        : '<iframe src="https://www.youtube-nocookie.com/embed/' + l.yt + '?rel=0" allowfullscreen></iframe>';

    const quizChapterHtml = Array.isArray(c.quizChapters)
        ? '<div style="margin-top:16px"><div style="font-weight:700;color:var(--navy);font-size:14px;margin-bottom:6px">แบบทดสอบแยกตามบท</div>' +
        c.quizChapters.map((ch, ci) => '<button class="btn alt" style="display:block;width:100%;margin-top:6px;padding:7px 10px;font-size:12px;white-space:normal" onclick="quiz(\'' + k + '\',' + ci + ')">' + ch.title + ' (' + ch.quiz.length + ' ข้อ)</button>').join('') +
        '</div>'
        : '';
    const sidebarHtml = Array.isArray(c.chapters)
        ? c.chapters.map((ch, ci) => {
            const items = allL.map((x, idx) => ({ x, idx })).filter(o => o.x.ci === ci);
            const hasQ = ch.quiz && ch.quiz.length > 0;
            return '<div style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px dashed var(--navy)"><div style="font-weight:700;color:var(--navy);font-size:14px;margin-bottom:6px">' + (ch.title || 'บทที่ ' + (ci + 1)) + '</div>' +
                items.map(({ x, idx }) => '<div class="les ' + (idx == i ? 'on' : '') + '" onclick="course(\'' + k + '\',' + idx + ')"><div class="dot ' + (d.includes(idx) ? 'd' : '') + '">' + (d.includes(idx) ? '✓' : (ci + 1) + '.' + (x.li + 1)) + '</div>' + x.t + '</div>').join('') +
                (hasQ ? '<button class="btn alt" style="margin-top:6px;padding:6px 12px;font-size:13px" onclick="quiz(\'' + k + '\',' + ci + ')">ทำข้อสอบบทนี้ (' + ch.quiz.length + ' ข้อ)</button>' : '') +
                '</div>';
        }).join('')
        : allL.map((x, j) => '<div class="les ' + (j == i ? 'on' : '') + '" onclick="course(\'' + k + '\',' + j + ')"><div class="dot ' + (d.includes(j) ? 'd' : '') + '">' + (d.includes(j) ? '✓' : pi + '.' + (j + 1)) + '</div>' + x.t + '</div>').join('') + quizChapterHtml;
    const hasLessonQuizChapters = Array.isArray(c.quizChapters) && c.quizChapters.length === allL.length;
    const lessonQuizIndex = Array.isArray(c.chapters)
        ? l.ci
        : l.quizChapterIndex != null ? l.quizChapterIndex : hasLessonQuizChapters ? i : null;
    const lessonQuizLabel = Array.isArray(c.quizChapters) && lessonQuizIndex == null ? 'ทำข้อสอบรวมทุกบท' : 'ทำข้อสอบบทนี้';

    app('<p><button class="btn ghost" onclick="home()">← กลับ</button></p><div class=lay><div><div class=fig>Part ' + pi + ' · ' + l.chTitle + ' · ' + c.en + '</div><h2 style="font-size:26px">' + l.t + '</h2><div class=vid id=vd>' + v + '</div><div class=row><button class=btn onclick="fin()">✓ เรียนจบคลิปนี้</button><button class=btn ' + (last ? 'disabled' : '') + ' onclick="course(\'' + k + '\',' + (i + 1) + ')">คลิปถัดไป →</button><button class="btn alt" onclick="quiz(\'' + k + '\',' + (lessonQuizIndex == null ? 'null' : lessonQuizIndex) + ')">' + lessonQuizLabel + '</button></div><div class=card style="margin-top:22px"><b>📝 โน้ตของ ' + (getUser() || 'ฉัน') + '</b><textarea id=nt placeholder="จดสิ่งที่ได้เรียนในคลิปนี้..." oninput="W(uk(\'n_\'+cur.k+\'_\'+cur.i),this.value)"></textarea></div></div><div class=card><div class=fig>Part progress ' + pct(k) + '%</div>' + sb(pct(k)) + sidebarHtml + '</div></div>');
    $('#nt').value = L(uk('n_' + k + '_' + i), '');
}

function fin() {
    const { k, i } = cur, allL = getLessons(k);
    done[k] = done[k] || [];
    if (!done[k].includes(i)) done[k].push(i);
    W(uk('done'), done);
    logEv('lesson_done', { part: k, lesson: i, title: (allL[i] || {}).t || '', pct: total() });
    $('#vd').insertAdjacentHTML('beforeend', '<div class=stamp><b>COMPLETED ✓</b></div>');
    setTimeout(() => course(k, Math.min(i + 1, allL.length - 1)), 1100);
}

function quiz(k, ci = null) {
    const set = getQuizSet(k, ci);
    if (!set.list.length) {
        alert('ยังไม่มีข้อสอบในบทนี้');
        return;
    }
    q = { k, ci: set.ci, label: set.label, list: set.list, i: 0, s: 0, t: Date.now(), a: 0, r: [], w: [] };
    qs();
}

function qs() {
    const Q = q.list[q.i], n = q.list.length;
    app('<div class=timer><span>⏱ <span id=tm>' + fmt(Math.floor((Date.now() - q.t) / 1000)) + '</span></span><span>คะแนน ' + q.s + '/' + n + '</span></div><div class=dots>' + q.list.map((x, j) => '<i class="' + (q.r[j] || (j == q.i ? 'cu' : '')) + '"></i>').join('') + '</div><div class=card><div class=fig>ข้อ ' + (q.i + 1) + ' / ' + n + ' · ' + q.label + '</div><h3 style="font-size:21px">' + Q.q + '</h3>' + Q.c.map((x, j) => '<button class=ch onclick="pk(' + j + ')"><b>' + (j + 1) + '.</b> ' + x + '</button>').join('') + '<div id=ex></div><p style="font-size:12px;color:#667">เคล็ดลับ : กดเลข 1–4 เพื่อตอบ และ Enter เพื่อไปข้อต่อไป</p></div>');
    inq = 1;
    tm = setInterval(() => {
        const e = $('#tm');
        if (e) e.textContent = fmt(Math.floor((Date.now() - q.t) / 1000));
    }, 1000);
}

function pk(j) {
    if (q.a) return;
    const Q = q.list[q.i], b = document.querySelectorAll('.ch');
    if (j >= b.length) return;
    q.a = 1;
    b[Q.a].classList.add('ok');
    q.r[q.i] = j == Q.a ? 'ok' : 'no';
    if (j == Q.a) q.s++;
    else {
        b[j].classList.add('no');
        q.w.push(q.i);
    }
    const last = q.i == q.list.length - 1;
    $('#ex').innerHTML = '<div class=exp><b>' + (j == Q.a ? 'ถูกต้อง 🎉' : 'ยังไม่ถูก') + '</b><br>เฉลย: ' + Q.e + '</div><div class=row><button id=nb class=btn onclick="' + (last ? 'qe()' : 'nx()') + '">' + (last ? 'ดูผลคะแนน' : 'ข้อต่อไป →') + '</button></div>';
}

function nx() {
    q.i++;
    q.a = 0;
    qs();
}

function qe() {
    const sec = Math.floor((Date.now() - q.t) / 1000), n = q.list.length, p = Math.round(q.s / n * 100);
    logEv('quiz', { part: q.k, quiz: q.label, score: q.s, of: n, sec: sec });
    const backArg = q.ci != null ? q.ci : 'null';
    app('<div class=card style="text-align:center;max-width:560px;margin:20px auto"><div class=fig style="display:inline-block">Result · ' + q.label + '</div><h1 style="font-size:30px">ทำข้อสอบเสร็จแล้ว</h1><svg class=ring viewBox="0 0 120 120"><circle cx=60 cy=60 r=54 fill=none stroke="#e6f0ff" stroke-width=10 /><circle cx=60 cy=60 r=54 fill=none stroke="' + (p >= 50 ? '#1f9d61' : '#d64545') + '" stroke-width=10 stroke-linecap=round transform="rotate(-90 60 60)" stroke-dashoffset=' + (339.3 * (1 - p / 100)) + ' /><text x=60 y=68 text-anchor=middle font-size=26 font-weight=700 fill="#0f2a5c">' + q.s + '/' + n + '</text></svg><h2>' + (p >= 80 ? 'ยอดเยี่ยม!' : p >= 50 ? 'ดีแล้ว ทบทวนอีกนิด' : 'ลองกลับไปดูคลิปอีกรอบนะ') + '</h2><p>ใช้เวลา ' + fmt(sec) + ' นาที · ' + p + '%</p>' +
        (q.w.length ? '<div style="text-align:left"><div class=fig>ทบทวนข้อที่ผิด</div>' + q.w.map(i => '<div class=exp><b>' + q.list[i].q + '</b><br>ตอบ : ' + q.list[i].c[q.list[i].a] + '<br>' + q.list[i].e + '</div>').join('') + '</div>' : '') +
        '<div class=row style="justify-content:center"><button class=btn onclick="quiz(\'' + q.k + '\',' + backArg + ')">ทำอีกครั้ง</button><button class="btn alt" onclick="course(\'' + q.k + '\',' + (cur.i || 0) + ')">กลับไปเรียน</button><button class="btn ghost" onclick="home()">หน้าแรก</button></div></div>');
}

function vocab(k) {
    app('<p><button class="btn ghost" onclick="home()">← กลับ</button></p><div class=fig>Glossary · ' + C[k].en + '</div><h1 style="font-size:32px">' + C[k].ic + ' สรุปคำศัพท์ ' + C[k].name + '</h1><input class=sr placeholder="🔍 ค้นหาคำศัพท์..." oninput="const v=this.value.toLowerCase();document.querySelectorAll(\'.fc\').forEach(e=>e.style.display=e.textContent.toLowerCase().includes(v)?\'\':\'none\')"><p style="font-size:13px">คลิกที่การ์ดเพื่อพลิกดูความหมาย (ลองเดาก่อนพลิก)</p><div class=vg>' + C[k].vocab.map(v => '<div class=fc onclick="this.classList.toggle(\'f\')"><div class=fi><div class=fa>' + v[0] + '</div><div class=fb>' + v[1] + '</div></div></div>').join('') + '</div>');
}

L('geo_ok', 0) ? home() : gate();