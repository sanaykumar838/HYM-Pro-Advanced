/** Step-specific applicant/contact/bank autofill actions. Keep field order and waits compatible with the legacy flow. */
export async function fillFamilyDetails({ saved, findInput, setValue, setSelect, religion, onProgress }) {
  const p = saved || {};
  onProgress(20);
  const r1 = p.fBn ? setValue(findInput('পিতার নাম (বাংলা)'), p.fBn) : '⏭️';
  const r2 = p.fEn ? setValue(findInput('পিতার নাম (ইংরেজি)'), p.fEn) : '⏭️';
  const r3 = p.mBn ? setValue(findInput('মাতার নাম (বাংলা)'), p.mBn) : '⏭️';
  const r4 = p.mEn ? setValue(findInput('মাতার নাম (ইংরেজি)'), p.mEn) : '⏭️';
  const r5 = p.mob ? setValue(findInput('মোবাইল নম্বর'), p.mob) : '⏭️';
  onProgress(65);
  const r6 = await setSelect('বৈবাহিক অবস্থা', 'বিবাহিত');
  const r7 = await setSelect('ধর্ম', religion || 'ইসলাম');
  onProgress(100);
  return `F:${r1}/${r2} M:${r3}/${r4} Mob:${r5} বিবাহ:${r6} ধর্ম:${r7}`;
}

export async function fillContactDetails({ document, postCode, village, findInput, setValue, wait, setCheckbox, onProgress }) {
  onProgress(30);
  const r1 = setValue(findInput(['পোস্ট কোড', 'পোস্টকোড']), postCode);
  const r2 = setValue(findInput(['গ্রাম', 'মহল্লা', 'বাড়ি', 'হোল্ডিং'], document, ['একই']), village);
  await wait(90);
  onProgress(75);
  const r3 = await setCheckbox('তথ্য সংগ্রহের ঠিকানা একই', true);
  onProgress(100);
  return `কোড:${r1} গ্রাম:${r2} একই:${r3}`;
}

export async function fillBankDetails({ document, branch, setSelect, setRadio, wait, onProgress }) {
  onProgress(40);
  let r1 = await setSelect(['অ্যাকাউন্টের মালিকানা', 'একাউন্টের মালিকানা', 'মালিকানা'], ['নিজ', 'নিজস্ব']);
  if (r1 === '❌') r1 = await setRadio(['অ্যাকাউন্টের মালিকানা', 'একাউন্টের মালিকানা', 'মালিকানা'], ['নিজ', 'নিজস্ব']);
  await wait(110);
  onProgress(80);
  const r2 = await setSelect(['শাখার নাম', 'ব্যাংক শাখা', 'শাখা'], [branch, branch.replace(/\\s*শাখা$/, '')], document, [], true);
  onProgress(100);
  return `মালিকানা:${r1} শাখা:${r2}`;
}
