// ラベル1枚の物理サイズ (mm)
const LABEL_W = 15;
const LABEL_H = 7;
const GAP = 0.6;
const MARGIN = 5;

// 用紙サイズ定義 (mm)
const PAPER_CONFIGS = {
  postcard: {
    name: "ハガキサイズ",
    width: 100,
    height: 148,
    className: "postcard"
  },
  a4: {
    name: "A4サイズ",
    width: 210,
    height: 297,
    className: "a4"
  }
};

// 収容可能最大枚数を計算
function calcMaxLabels(paperKey) {
  const cfg = PAPER_CONFIGS[paperKey];
  const innerW = cfg.width - MARGIN * 2;
  const innerH = cfg.height - MARGIN * 2;
  const cols = Math.floor((innerW + GAP) / (LABEL_W + GAP));
  const rows = Math.floor((innerH + GAP) / (LABEL_H + GAP));
  return {
    cols,
    rows,
    max: cols * rows
  };
}

// アプリ状態
let currentPaper = "postcard";
let maxLabels = calcMaxLabels("postcard").max;
let labels = [];

// ローマ数字変換（月用）
const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

// 初期化
window.addEventListener("DOMContentLoaded", () => {
  const pc = calcMaxLabels("postcard");
  const a4 = calcMaxLabels("a4");
  document.getElementById("postcard-max-info").textContent = `最大 ${pc.max} 枚 (${pc.cols}列 × ${pc.rows}行)`;
  document.getElementById("a4-max-info").textContent = `最大 ${a4.max} 枚 (${a4.cols}列 × ${a4.rows}行)`;

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("date-input").value = today;
});

// 用紙サイズ選択
function selectPaper(paperKey) {
  currentPaper = paperKey;
  const info = calcMaxLabels(paperKey);
  maxLabels = info.max;

  if (labels.length > maxLabels) {
    alert(`選択した用紙の上限（${maxLabels}枚）を超えているため、超過分のラベルを削除しました。`);
    labels = labels.slice(0, maxLabels);
  }

  document.getElementById("setup-screen").classList.add("hidden");
  document.getElementById("editor-screen").classList.remove("hidden");

  document.getElementById("current-paper-badge").textContent = `${PAPER_CONFIGS[paperKey].name} (${info.cols}列×${info.rows}行)`;

  const sheet = document.getElementById("print-sheet");
  sheet.className = `print-sheet ${PAPER_CONFIGS[paperKey].className}`;

  renderAll();
}

function backToSetup() {
  document.getElementById("editor-screen").classList.add("hidden");
  document.getElementById("setup-screen").classList.remove("hidden");
}

// 3行目（詳細場所）の定型文プリセット挿入（___ 部分を選択状態にしてすぐ書き換えられるようにする）
function applyDetailPreset(templateText) {
  const input = document.getElementById("detail-loc-input");
  input.value = templateText;
  input.focus();
  const placeholderIdx = templateText.indexOf("___");
  if (placeholderIdx !== -1) {
    input.setSelectionRange(placeholderIdx, placeholderIdx + 3);
  }
}

// 採集法プリセット挿入
function setMethodPreset(methodText) {
  const input = document.getElementById("method-input");
  input.value = methodText;
  input.focus();
}

// 共通採集者名トグル
function toggleCommonCollector() {
  const useCommon = document.getElementById("use-common-collector").checked;
  const indBox = document.getElementById("individual-collector-box");
  if (useCommon) {
    indBox.classList.add("hidden");
  } else {
    indBox.classList.remove("hidden");
  }
  renderAll();
}

function onCommonCollectorChange() {
  renderAll();
}

// 個別ラベルの共通採集者チェック切り替え
function toggleLabelCommonCollector(id, checked) {
  const target = labels.find(l => l.id === id);
  if (target) {
    target.useCommonCollector = checked;
    if (!checked && !target.collectorFirst && !target.collectorLast) {
      target.collectorFirst = document.getElementById("collector-first").value.trim();
      target.collectorLast = document.getElementById("collector-last").value.trim();
    }
    renderAll();
  }
}

// 日本語（漢字・ひらがな・カタカナ）を含むか判定
function containsJapanese(text) {
  return /[぀-ゟ゠-ヿ一-龯]/.test(text);
}

// かな → ヘボン式ローマ字変換テーブル
const KANA_ROMAJI_MAP = {
  "きゃ":"kya","きゅ":"kyu","きょ":"kyo",
  "しゃ":"sha","しゅ":"shu","しょ":"sho",
  "ちゃ":"cha","ちゅ":"chu","ちょ":"cho",
  "にゃ":"nya","にゅ":"nyu","にょ":"nyo",
  "ひゃ":"hya","ひゅ":"hyu","ひょ":"hyo",
  "みゃ":"mya","みゅ":"myu","みょ":"myo",
  "りゃ":"rya","りゅ":"ryu","りょ":"ryo",
  "ぎゃ":"gya","ぎゅ":"gyu","ぎょ":"gyo",
  "じゃ":"ja","じゅ":"ju","じょ":"jo",
  "びゃ":"bya","びゅ":"byu","びょ":"byo",
  "ぴゃ":"pya","ぴゅ":"pyu","ぴょ":"pyo",
  "あ":"a","い":"i","う":"u","え":"e","お":"o",
  "か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko",
  "さ":"sa","し":"shi","す":"su","せ":"se","そ":"so",
  "た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to",
  "な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no",
  "は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho",
  "ま":"ma","み":"mi","む":"mu","め":"me","も":"mo",
  "や":"ya","ゆ":"yu","よ":"yo",
  "ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro",
  "わ":"wa","を":"o","ん":"n",
  "が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go",
  "ざ":"za","じ":"ji","ず":"zu","ぜ":"ze","ぞ":"zo",
  "だ":"da","ぢ":"ji","づ":"zu","で":"de","ど":"do",
  "ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo",
  "ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po",
  "ー":""
};

function katakanaToHiragana(str) {
  return str.replace(/[ァ-ヶ]/g, ch =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

function kanaToRomaji(kanaStr) {
  const hira = katakanaToHiragana(kanaStr);
  let res = "";
  let i = 0;
  while (i < hira.length) {
    const ch = hira[i];
    if (ch === "っ") {
      const nextTwo = hira.slice(i + 1, i + 3);
      const nextOne = hira[i + 1] || "";
      const nextRomaji = KANA_ROMAJI_MAP[nextTwo] || KANA_ROMAJI_MAP[nextOne] || "";
      if (nextRomaji) {
        res += nextRomaji.startsWith("ch") ? "t" : nextRomaji[0];
      }
      i++;
      continue;
    }
    const two = hira.slice(i, i + 2);
    if (KANA_ROMAJI_MAP[two] !== undefined) {
      res += KANA_ROMAJI_MAP[two];
      i += 2;
      continue;
    }
    if (KANA_ROMAJI_MAP[ch] !== undefined) {
      let r = KANA_ROMAJI_MAP[ch];
      if (ch === "ん") {
        const nextTwo = hira.slice(i + 1, i + 3);
        const nextOne = hira[i + 1] || "";
        const nextRomaji = KANA_ROMAJI_MAP[nextTwo] || KANA_ROMAJI_MAP[nextOne] || "";
        if (/^[bmp]/.test(nextRomaji)) {
          r = "m";
        }
      }
      res += r;
      i++;
      continue;
    }
    res += ch;
    i++;
  }
  return res;
}

// 漢字を含む日本語地名をオンラインAPI＋かなローマ字化で変換
async function japanesePlaceToRomaji(text) {
  if (!text || !containsJapanese(text)) return text;

  const segments = text.split(",").map(s => s.trim());
  const convertedSegments = [];

  for (const seg of segments) {
    if (!containsJapanese(seg)) {
      convertedSegments.push(seg);
      continue;
    }

    let readingKana = "";

    if (/[一-龯]/.test(seg)) {
      try {
        const wikiRes = await fetch(
          `https://ja.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(seg)}&format=json&origin=*`
        );
        if (wikiRes.ok) {
          const wikiData = await wikiRes.json();
          const snippet = wikiData?.query?.search?.[0]?.snippet || "";
          const cleanSnippet = snippet.replace(/<[^>]+>/g, "");
          const match = cleanSnippet.match(/[（(]([ぁ-んァ-ヶー]+)[）)]/);
          if (match && match[1]) {
            readingKana = match[1];
          }
        }
      } catch (e) {
        console.warn("読み仮名取得スキップ:", e);
      }
    }

    const sourceKana = readingKana || seg;
    if (!/[一-龯]/.test(sourceKana)) {
      let romaji = kanaToRomaji(sourceKana).trim();
      if (romaji) {
        romaji = romaji.charAt(0).toUpperCase() + romaji.slice(1);
        convertedSegments.push(romaji);
        continue;
      }
    }

    convertedSegments.push(seg);
  }

  return convertedSegments.join(", ");
}

// ボタンから手動でローマ字変換を実行
async function convertCityFieldToRomaji() {
  const input = document.getElementById("city-input");
  const statusEl = document.getElementById("geo-status");
  const btn = document.getElementById("romaji-convert-btn");
  const original = input.value.trim();
  if (!original) return;

  btn.disabled = true;
  btn.textContent = "変換中...";
  try {
    const converted = await japanesePlaceToRomaji(original);
    input.value = converted;
    if (containsJapanese(converted)) {
      statusEl.textContent = "※一部の漢字は読みが特定できなかったため、直接ローマ字に修正してください。";
      statusEl.className = "status-msg err";
    } else {
      statusEl.textContent = "✓ ローマ字表記に変換しました。";
      statusEl.className = "status-msg ok";
    }
  } finally {
    btn.disabled = false;
    btn.textContent = "漢字・カナをローマ字変換";
  }
}

// 座標パース & 逆ジオコーディング
async function fetchLocationFromCoords() {
  const raw = document.getElementById("coord-input").value.trim();
  const statusEl = document.getElementById("geo-status");
  const btn = document.getElementById("fetch-geo-btn");

  const cleaned = raw.replace(/[()（）]/g, "").trim();
  const parts = cleaned.split(/[,、\s]+/).filter(Boolean);

  if (parts.length < 2) {
    statusEl.textContent = "エラー: (36.5065, 139.7833) の形式で緯度・経度を入力してください。";
    statusEl.className = "status-msg err";
    return;
  }

  const lat = parseFloat(parts[0]);
  const lon = parseFloat(parts[1]);

  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    statusEl.textContent = "エラー: 有効な緯度(-90〜90)・経度(-180〜180)ではありません。";
    statusEl.className = "status-msg err";
    return;
  }

  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  const formattedLatLon = `${Math.abs(lat).toFixed(4)}°${latDir} ${Math.abs(lon).toFixed(4)}°${lonDir}`;
  document.getElementById("latlon-display").value = formattedLatLon;

  statusEl.textContent = "住所情報を取得中...";
  statusEl.className = "status-msg";
  btn.disabled = true;

  try {
    const [enRes, jaRes] = await Promise.all([
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=en`),
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ja`)
    ]);

    if (!enRes.ok || !jaRes.ok) {
      throw new Error("API応答エラー");
    }

    const enData = await enRes.json();
    const jaData = await jaRes.json();

    const enAddr = enData.address || {};
    const jaAddr = jaData.address || {};

    // 国名
    const country = (enAddr.country || "JAPAN").toUpperCase();
    document.getElementById("country-input").value = country;

    // 都道府県
    let pref = enAddr.province || enAddr.state || "";
    pref = formatJapanesePrefectureRomaji(pref);
    document.getElementById("pref-input").value = pref;

    // 市区町村・町名
    const enMunicipality = enAddr.city || enAddr.town || enAddr.village || enAddr.county || "";
    const jaMunicipality = jaAddr.city || jaAddr.town || jaAddr.village || jaAddr.county || "";
    const formattedMunicipality = formatJapaneseMunicipalityRomaji(enMunicipality, jaMunicipality);

    const enSub = enAddr.suburb || enAddr.neighbourhood || enAddr.quarter || "";
    const cityParts = [formattedMunicipality, enSub].filter(Boolean);
    let combinedCity = formatJapaneseCityRomaji(cityParts.join(", "));

    if (containsJapanese(combinedCity)) {
      combinedCity = await japanesePlaceToRomaji(combinedCity);
    }
    document.getElementById("city-input").value = combinedCity;

    // 日本語地名（最下行用）
    const jpParts = [
      jaMunicipality,
      jaAddr.suburb || jaAddr.neighbourhood || jaAddr.quarter || ""
    ].filter(Boolean);
    document.getElementById("jp-loc-input").value = jpParts.join("");

    if (containsJapanese(combinedCity)) {
      statusEl.textContent = "✓ 座標から取得しました（一部の漢字地名は必要に応じてローマ字へ修正してください）。";
    } else {
      statusEl.textContent = "✓ 座標から国・都道府県・地名をローマ字で自動入力しました。";
    }
    statusEl.className = "status-msg ok";
  } catch (err) {
    console.error(err);
    statusEl.textContent = "座標の数値は反映しましたが、住所の自動取得に失敗しました（手動入力してください）。";
    statusEl.className = "status-msg err";
  } finally {
    btn.disabled = false;
  }
}

// 日本の都道府県名を標本ラベル風ローマ字（例: Tochigi-ken）に整形
function formatJapanesePrefectureRomaji(rawPref) {
  if (!rawPref) return "";
  let s = rawPref.replace(/\s+Prefecture$/i, "").trim();
  if (/^Tokyo$/i.test(s)) return "Tokyo-to";
  if (/^Hokkaido$/i.test(s)) return "Hokkaidō";
  if (/^Osaka$/i.test(s)) return "Ōsaka-fu";
  if (/^Kyoto$/i.test(s)) return "Kyōto-fu";
  if (s && !s.includes("-")) {
    return `${s}-ken`;
  }
  return s;
}

// 英語の市区町村名と日本語の市区町村名を照合し、-shi / -ku / -cho / -mura を自動付与
function formatJapaneseMunicipalityRomaji(enName, jaName) {
  if (!enName) return "";
  let base = formatJapaneseCityRomaji(enName).trim();
  if (/-(shi|ku|chō|cho|machi|mura|son|gun)$/i.test(base)) {
    return base;
  }
  if (jaName.endsWith("市")) return `${base}-shi`;
  if (jaName.endsWith("区")) return `${base}-ku`;
  if (jaName.endsWith("町")) return `${base}-chō`;
  if (jaName.endsWith("村")) return `${base}-mura`;
  if (jaName.endsWith("郡")) return `${base}-gun`;
  return base;
}

// City / Ward / Town 表記を標本ラベル風（-shi, -ku, -cho）に整形
function formatJapaneseCityRomaji(rawCity) {
  if (!rawCity) return "";
  return rawCity
    .replace(/\s+City/gi, "-shi")
    .replace(/\s+Ward/gi, "-ku")
    .replace(/\s+Town/gi, "-chō")
    .replace(/\s+Village/gi, "-mura");
}

// 日付を標本ラベル形式 (DD.ROMAN.YYYY 例: 05.VIII.2024) に変換
function formatSpecimenDate(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  const monthIdx = parseInt(m, 10) - 1;
  const roman = ROMAN_MONTHS[monthIdx] || m;
  return `${d.padStart(2, "0")}.${roman}.${y}`;
}

// ラベル追加
function addLabels() {
  const remaining = maxLabels - labels.length;
  if (remaining <= 0) {
    updateLimitUI();
    return;
  }

  let qty = parseInt(document.getElementById("add-qty").value, 10) || 1;
  if (qty < 1) qty = 1;
  if (qty > remaining) {
    qty = remaining;
  }

  const useCommon = document.getElementById("use-common-collector").checked;
  const indFirst = document.getElementById("ind-first").value.trim();
  const indLast = document.getElementById("ind-last").value.trim();

  const template = {
    country: document.getElementById("country-input").value.trim(),
    pref: document.getElementById("pref-input").value.trim(),
    city: document.getElementById("city-input").value.trim(),
    detailLoc: document.getElementById("detail-loc-input").value.trim(),
    dateStr: document.getElementById("date-input").value,
    method: document.getElementById("method-input").value.trim(),
    latLon: document.getElementById("latlon-display").value.trim(),
    jpLoc: document.getElementById("jp-loc-input").value.trim(),
    useCommonCollector: useCommon,
    collectorFirst: indFirst,
    collectorLast: indLast
  };

  for (let i = 0; i < qty; i++) {
    labels.push({
      id: Date.now() + Math.random(),
      ...template
    });
  }

  renderAll();
}

// 単一ラベル削除
function removeLabel(id) {
  labels = labels.filter(l => l.id !== id);
  renderAll();
}

// 全削除
function clearAllLabels() {
  if (labels.length === 0) return;
  if (confirm("配置済みのラベルをすべて削除しますか？")) {
    labels = [];
    renderAll();
  }
}

// 上限チェックとUI更新
function updateLimitUI() {
  const countEl = document.getElementById("count-display");
  const addBtn = document.getElementById("add-label-btn");
  const qtyInput = document.getElementById("add-qty");
  const warnEl = document.getElementById("limit-warning");

  const current = labels.length;
  const remaining = maxLabels - current;

  countEl.textContent = `${current} / ${maxLabels} 枚`;

  if (remaining <= 0) {
    countEl.classList.add("is-full");
    addBtn.disabled = true;
    qtyInput.disabled = true;
    warnEl.classList.remove("hidden");
  } else {
    countEl.classList.remove("is-full");
    addBtn.disabled = false;
    qtyInput.disabled = false;
    qtyInput.max = remaining;
    if (parseInt(qtyInput.value, 10) > remaining) {
      qtyInput.value = remaining;
    }
    warnEl.classList.add("hidden");
  }
}

// 採集者名文字列の生成 (例: Namae MYŌJI)
function getFormattedCollector(lbl) {
  const commonFirst = document.getElementById("collector-first").value.trim();
  const commonLast = document.getElementById("collector-last").value.trim();

  const first = lbl.useCommonCollector ? commonFirst : lbl.collectorFirst;
  const last = lbl.useCommonCollector ? commonLast : lbl.collectorLast;

  if (!first && !last) return "";
  const formattedFirst = first ? first.charAt(0).toUpperCase() + first.slice(1) : "";
  const formattedLast = last ? last.toUpperCase() : "";
  return [formattedFirst, formattedLast].filter(Boolean).join(" ");
}

// 全体再描画
function renderAll() {
  updateLimitUI();
  renderSheet();
  renderList();
}

// 印刷シート上のラベル描画（6行構成）
function renderSheet() {
  const sheet = document.getElementById("print-sheet");
  sheet.innerHTML = "";

  labels.forEach(lbl => {
    const div = document.createElement("div");
    div.className = "specimen-label";

    // 1行目: JAPAN: Tochigi-ken,
    const line1 = [
      lbl.country ? `${lbl.country}:` : "",
      lbl.pref ? `${lbl.pref},` : ""
    ].filter(Boolean).join(" ");

    // 2行目: Kanuma-shi, Ikenomori,
    const line2 = lbl.city ? (lbl.city.endsWith(",") ? lbl.city : `${lbl.city},`) : "";

    // 3行目: Left bank of Ara-kawa Riv.,
    const line3 = lbl.detailLoc ? (lbl.detailLoc.endsWith(",") ? lbl.detailLoc : `${lbl.detailLoc},`) : "";

    // 4行目: 08.XII.2026, Namae MYŌJI,
    const datePart = formatSpecimenDate(lbl.dateStr);
    const collectorPart = getFormattedCollector(lbl);
    const line4Items = [datePart, collectorPart].filter(Boolean);
    const line4 = line4Items.length > 0 ? `${line4Items.join(", ")},` : "";

    // 5行目: 36.5065°N 139.7833°E, (BT.)
    const line5Items = [
      lbl.latLon ? `${lbl.latLon},` : "",
      lbl.method
    ].filter(Boolean);
    const line5 = line5Items.join(" ");

    // 6行目: 鹿沼市池ノ森
    const line6 = lbl.jpLoc || "";

    const lines = [
      { text: line1, isJp: false },
      { text: line2, isJp: false },
      { text: line3, isJp: false },
      { text: line4, isJp: false },
      { text: line5, isJp: false },
      { text: line6, isJp: true }
    ];

    lines.forEach(item => {
      const span = document.createElement("div");
      span.className = item.isJp ? "lbl-line jp" : "lbl-line";
      span.textContent = item.text || " ";
      div.appendChild(span);
    });

    sheet.appendChild(div);
  });

  // 15mm幅からはみ出す長い行を自動で横幅圧縮（scaleX）して見切れを防止
  requestAnimationFrame(() => {
    const lineEls = sheet.querySelectorAll(".lbl-line");
    lineEls.forEach(el => {
      const parentW = el.parentElement.clientWidth - 2;
      const scrollW = el.scrollWidth;
      if (scrollW > parentW && parentW > 0) {
        const scale = parentW / scrollW;
        el.style.transform = `scaleX(${scale.toFixed(3)})`;
      }
    });
  });
}

// 左側管理リストの描画
function renderList() {
  const container = document.getElementById("label-list-container");
  container.innerHTML = "";

  if (labels.length === 0) {
    container.innerHTML = `<div class="help-text" style="text-align:center; padding:12px;">まだラベルがありません。「＋ ラベルを追加」を押してください。</div>`;
    return;
  }

  labels.forEach((lbl, idx) => {
    const item = document.createElement("div");
    item.className = "label-item";

    const collectorName = getFormattedCollector(lbl) || "(採集者なし)";
    const summary = `#${idx + 1} ${lbl.pref || lbl.country || "無題"} | ${formatSpecimenDate(lbl.dateStr)} | ${collectorName}`;

    item.innerHTML = `
      <div class="label-item-info" title="${summary}">${summary}</div>
      <div class="label-item-actions">
        <label class="mini-check" title="ページ共通の採集者名を使用">
          <input type="checkbox" ${lbl.useCommonCollector ? "checked" : ""} onchange="toggleLabelCommonCollector(${lbl.id}, this.checked)">
          共通名
        </label>
        <button type="button" class="btn-icon-del" title="削除" onclick="removeLabel(${lbl.id})">✕</button>
      </div>
    `;
    container.appendChild(item);
  });
}
