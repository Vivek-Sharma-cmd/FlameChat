import "./globals.css";


export const metadata = {
  title: "FlameChat - Anonymous Text & Video Chat",
  description: "Instantly meet and chat with strangers worldwide. Fully anonymous text and HD video calling, no registration required.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="ambient-glow"></div>
        {children}
      </body>
    </html>
  );
}
