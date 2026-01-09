/**
 * 共有ドライブ上のテンプレートフォルダを、学生がボタンを押したら
 * その学生のマイドライブ直下（または任意の親フォルダ配下）にコピーする。
 *
 * ・実行主体：アクセスしているユーザー（学生本人）
 * ・SOURCE_FOLDER_ID：コピー元フォルダを1つ指定
 * ・DEST_PARENT_FOLDER_NAME：指定すると、その名前の親フォルダを作成して
 *   その下にテンプレートをコピー。空文字ならマイドライブ直下にコピー。
 */

const SOURCE_FOLDER_ID = '17Mu4HG7SiYuBOKoN84Em45gEsNOpv_zn'; // ←置き換え
const DEST_PARENT_FOLDER_NAME = ''; // 例: '2025_春_情報A'（空なら親フォルダなし）

function doGet() {
  const html = HtmlService.createTemplateFromFile('page').evaluate()
    .setTitle('教材コピー（1フォルダ版）v1.0.1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return html;
}

/**
 * コピー本体。クライアントの「コピー開始」ボタンから呼ばれる。
 * 返り値は進捗/結果メッセージの配列。
 */
function copyForUser() {
  const results = [];
  const userRoot = DriveApp.getRootFolder();

  // 親フォルダ（任意）
  let parent = userRoot;
  if (DEST_PARENT_FOLDER_NAME && DEST_PARENT_FOLDER_NAME.trim()) {
    const name = generateNonConflictName_(userRoot, DEST_PARENT_FOLDER_NAME.trim());
    parent = userRoot.createFolder(name);
    results.push(`親フォルダ「${name}」を作成しました。`);
  }

  // 元フォルダをコピー
  if (!SOURCE_FOLDER_ID || !String(SOURCE_FOLDER_ID).trim()) {
    results.push('⚠️ フォルダIDが未設定のため処理を中止しました。');
    return results;
  }

  const src = DriveApp.getFolderById(SOURCE_FOLDER_ID);
  const destName = generateNonConflictName_(parent, src.getName());
  const dest = parent.createFolder(destName);

  copyFolderRecursively_(src, dest);
  results.push(`✅ 「${src.getName()}」を「${destName}」としてコピーしました。`);

  return results;
}

/** フォルダ内を再帰コピー（ファイル/サブフォルダすべて） */
function copyFolderRecursively_(srcFolder, destFolder) {
  // ファイル
  const files = srcFolder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    f.makeCopy(f.getName(), destFolder);
  }
  // サブフォルダ
  const folders = srcFolder.getFolders();
  while (folders.hasNext()) {
    const sub = folders.next();
    const newSub = destFolder.createFolder(sub.getName());
    copyFolderRecursively_(sub, newSub);
  }
}

/** 同名衝突を避けるために "(2)", "(3)" を付ける */
function generateNonConflictName_(parentFolder, baseName) {
  let name = baseName;
  let n = 2;
  while (folderExistsInParent_(parentFolder, name)) {
    name = `${baseName} (${n++})`;
  }
  return name;
}

function folderExistsInParent_(parentFolder, name) {
  const it = parentFolder.getFoldersByName(name);
  return it.hasNext();
}

/** HTMLテンプレートから呼ぶためのユーティリティ */
function getSourceFolderName() {
  // 画面に表示用：フォルダ名 or 取得失敗時はID
  try {
    return DriveApp.getFolderById(SOURCE_FOLDER_ID).getName();
  } catch (e) {
    return `ID: ${SOURCE_FOLDER_ID}（参照不可）`;
  }
}
