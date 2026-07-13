import "./globals.css";

export const metadata = {
  title: "Triagem Psicológica",
  description: "Triagem inicial digital assistida por IA — apoio à decisão do profissional de psicologia",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
