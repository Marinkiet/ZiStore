import SiteName from "@/components/SiteName";

export default function BrandLockup() {
  return (
    <span className="brand-lockup">
      <img src="/branding/zistore-mark.svg" alt="" className="brand-mark" />
      <span className="brand-copy">
        <span className="brand-name"><SiteName /></span>
        <span className="brand-slogan">Move different.</span>
      </span>
    </span>
  );
}
