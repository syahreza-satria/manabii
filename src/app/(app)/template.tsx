/** Transisi masuk halaman lewat CSS (.page-in): tetap terlihat tanpa JavaScript dan diputar ulang di tiap navigasi karena template dipasang ulang. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
