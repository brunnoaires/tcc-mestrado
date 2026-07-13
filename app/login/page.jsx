"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const router = useRouter();

  const entrar = async () => {
    setErro("");
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) {
      setErro("E-mail ou senha incorretos.");
      return;
    }
    router.push("/painel");
  };

  return (
    <main className="container" style={{ maxWidth: 420, paddingTop: 64 }}>
      <div className="cartao" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>🔒</div>
        <h1 className="titulo-secao">Área do profissional</h1>
        <p className="texto-sub">
          Acesso restrito. As contas de profissionais são criadas pelo administrador do sistema —
          não há cadastro público, por segurança dos dados dos pacientes.
        </p>
        <div style={{ display: "grid", gap: 8, textAlign: "left" }}>
          <input className="campo" type="email" placeholder="E-mail" value={email}
            onChange={(e) => setEmail(e.target.value)} />
          <input className="campo" type="password" placeholder="Senha" value={senha}
            onChange={(e) => setSenha(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") entrar(); }} />
        </div>
        {erro && <p style={{ color: "var(--emerg)", fontSize: 13 }}>{erro}</p>}
        <button className="botao-primario" style={{ width: "100%", marginTop: 12 }}
          disabled={carregando} onClick={entrar}>
          {carregando ? "Entrando…" : "Entrar"}
        </button>
      </div>
    </main>
  );
}
