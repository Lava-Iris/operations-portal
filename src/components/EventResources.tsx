import { safeHttpsUrl } from '../lib/safeUrl';

export default function EventResources({ driveUrl }: { driveUrl: string }) {
  const href = safeHttpsUrl(driveUrl);

  return (
    <section aria-labelledby="event-resources-heading" className="mb-5 rounded-[18px] border border-[#304537]/[.12] bg-white/[.94] p-7 shadow-[0_18px_50px_rgba(31,50,38,.07)] max-[600px]:rounded-[14px] max-[600px]:p-[22px]">
      <h2 className="mb-4 text-[1.2rem] font-bold" id="event-resources-heading">Resources</h2>
      <ul className="m-0 list-none p-0">
        <li className="text-[.92rem]">
          {href ? (
            <a className="font-bold text-[#276243] underline underline-offset-2" href={href} rel="noopener noreferrer" target="_blank">
              Google Drive folder<span className="sr-only"> (opens in a new tab)</span> ↗
            </a>
          ) : (
            <span className="text-[#5c6961]">Google Drive folder: unavailable</span>
          )}
        </li>
      </ul>
    </section>
  );
}
