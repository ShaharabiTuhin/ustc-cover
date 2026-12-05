// Site logo: the real USTC crest next to the university name set as text in a
// bold Roman-style serif, matching the original USTC wordmark — crisper than
// the cropped wordmark image at every size.
export default function LogoLockup({ crestClass = 'h-10', textClass = 'text-[11px] sm:text-[13px]' }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/ustc-logo.png" alt="USTC crest" className={`${crestClass} w-auto shrink-0`} />
      <span
        className={`leading-[1.15] font-bold tracking-wide text-[#00703c] uppercase select-none ${textClass}`}
        style={{ fontFamily: "Georgia, 'Times New Roman', Times, serif" }}
      >
        University of Science and
        <br />
        Technology Chittagong
      </span>
    </span>
  );
}
