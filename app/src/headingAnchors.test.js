import assert from 'node:assert/strict';
import test from 'node:test';

import { findHeadingIndex } from './headingAnchors.js';

const chapters = [
  ['1. 整体分工', '#1-整体分工'],
  ['2. RTSP 协议基础', '#2-rtsp-协议基础'],
  ['3. 拉流完整流程(重点)', '#3-拉流完整流程重点'],
  ['4. SDP 详解', '#4-sdp-详解'],
  ['5. RTP 详解', '#5-rtp-详解'],
  ['6. 各编码的 RTP 打包与解包', '#6-各编码的-rtp-打包与解包'],
  ['7. RTCP 详解', '#7-rtcp-详解'],
  ['8. 接收端内部处理:从收包到出画面', '#8-接收端内部处理从收包到出画面'],
  ['9. 推流流程(对比拉流)', '#9-推流流程对比拉流'],
  ['10. 相关协议与对比', '#10-相关协议与对比'],
  ['11. 使用场景与选型', '#11-使用场景与选型'],
  ['12. 调试工具与常用命令', '#12-调试工具与常用命令'],
  ['13. 常见问题排查', '#13-常见问题排查'],
];

const chapterHeadings = chapters.map(([text]) => ({ text }));
for (const [index, [text, href]] of chapters.entries()) {
  test(`resolves the chapter link for ${text}`, () => {
    assert.equal(findHeadingIndex(href, chapterHeadings), index);
    assert.equal(findHeadingIndex(`#${encodeURIComponent(href.slice(1))}`, chapterHeadings), index);
  });
}

test('matches common Markdown slugs without removing Chinese or underscores', () => {
  const examples = [
    ['Hello, World!', '#hello-world'],
    ['A & B / C: (D) [E].', '#a--b--c-d-e'],
    ['API_name v2.0 — 介绍（重点）！', '#api_name-v20--介绍重点'],
    ['  Mixed  CASE  ', '#mixed--case'],
    ['Café déjà vu', '#café-déjà-vu'],
    ['Linux/MacOS & C++', '#linuxmacos--c'],
    ['snake_case - already-hyphenated', '#snake_case---already-hyphenated'],
  ];
  for (const [text, href] of examples) {
    assert.equal(findHeadingIndex(href, [{ text }]), 0, text);
  }
});

test('uses outline indexes, skipping only headings with empty text', () => {
  const headings = [
    { text: '' }, { text: '   ' }, { text: '目录' },
    { text: '1. 整体分工' }, { text: '\n' }, { text: '2. RTSP 协议基础' },
  ];
  assert.equal(findHeadingIndex('#1-整体分工', headings), 1);
  assert.equal(findHeadingIndex('#2-rtsp-协议基础', headings), 2);
});

test('assigns duplicate suffixes across headings and existing suffixed slugs', () => {
  const headings = ['Intro', 'Intro-1', 'Intro', 'Intro', 'Intro-1', 'Intro'].map((text) => ({ text }));
  for (const [href, index] of [
    ['#intro', 0], ['#intro-1', 1], ['#intro-2', 2],
    ['#intro-3', 3], ['#intro-1-1', 4], ['#intro-4', 5],
  ]) {
    assert.equal(findHeadingIndex(href, headings), index, href);
  }
  assert.equal(findHeadingIndex('#介绍-1', [{ text: '介绍' }, { text: '介绍' }]), 1);
  assert.equal(findHeadingIndex('#same-2', ['Same', 'Same!', 'SAME'].map((text) => ({ text }))), 2);
});

test('keeps nonempty punctuation headings in the outline index', () => {
  const headings = ['!!!', '!!!', 'Next'].map((text) => ({ text }));
  assert.equal(findHeadingIndex('#-1', headings), 1);
  assert.equal(findHeadingIndex('#next', headings), 2);
});

test('matches anchors exactly instead of guessing from similar text', () => {
  for (const href of ['#整体分工', '#1.-整体分工', '#1-整体', '#1-整体分工-1', '#2-RTSP-协议基础', '#1-整体分工%20']) {
    assert.equal(findHeadingIndex(href, chapterHeadings), -1, href);
  }
});

test('leaves external, malformed, empty and unknown links unresolved', () => {
  for (const href of [
    null, undefined, '', '#', '#missing', '#%', '#%E4%B8', '#%FF',
    '#%2531-%25E6%2595%25B4%25E4%25BD%2593%25E5%2588%2586%25E5%25B7%25A5',
    'https://example.com/#1-整体分工', '/other#1-整体分工', 'mailto:test@example.com',
  ]) {
    assert.equal(findHeadingIndex(href, chapterHeadings), -1, String(href));
  }
  assert.equal(findHeadingIndex('#intro', []), -1);
});
