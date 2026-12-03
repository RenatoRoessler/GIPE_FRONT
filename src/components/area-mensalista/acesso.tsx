"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/ui/Logo";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { PasswordRequirements } from "@/components/ui/PasswordRequirements";
import type { ApiError } from "@/lib/api/errors";
import { consultarAcesso, criarSenha, entrar, esqueciSenha, redefinirSenha } from "@/lib/api/services/areaMensalistaAcesso";
import { formatDocumento } from "@/lib/documento";
import { PASSWORD_MIN_LENGTH } from "@/lib/password";
import { erroDocumento, errosPorCampo, novaSenhaSchema } from "@/lib/schemas/areaMensalista";
import { TIPO_PESSOA } from "@/types/mensalista";
import { BotaoLink, Cartao, Centro, Conteudo, Formulario, Legenda, TextoLink } from "./Area.styles";
import { Carregando, Falha, TituloTela } from "./comum";

const ERRO_LOGIN = "Documento ou senha inválidos.";
const REGRA_SENHA = [
  { id: "length", label: `Pelo menos ${PASSWORD_MIN_LENGTH} caracteres`, test: (v: string) => v.length >= PASSWORD_MIN_LENGTH },
];

function useDocumento() {
  const [juridica, setJuridica] = useState(false);
  const [documento, setDocumento] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const validar = () => {
    const falha = erroDocumento(documento, juridica);
    setErro(falha);
    return !falha;
  };
  const campos = (
    <>
      <OptionGroup
        legend="Tipo de pessoa"
        columns={2}
        value={juridica ? "pj" : "pf"}
        onChange={(valor) => {
          setJuridica(valor === "pj");
          setDocumento("");
          setErro(null);
        }}
        options={[
          { value: "pf", label: "Pessoa física" },
          { value: "pj", label: "Pessoa jurídica" },
        ]}
      />
      <Input
        label={juridica ? "CNPJ" : "CPF"}
        value={documento}
        error={erro ?? undefined}
        autoComplete="username"
        inputMode={juridica ? "text" : "numeric"}
        placeholder={juridica ? "00.000.000/0000-00" : "000.000.000-00"}
        onChange={(e) => setDocumento(formatDocumento(e.target.value, juridica ? TIPO_PESSOA.Juridica : TIPO_PESSOA.Fisica))}
      />
    </>
  );
  return { documento, validar, campos };
}

export function LoginTela({ aviso }: { aviso?: string }) {
  const router = useRouter();
  const doc = useDocumento();
  const [senha, setSenha] = useState("");
  const [manter, setManter] = useState(true);
  const [semSenha, setSemSenha] = useState(false);
  const login = useMutation<unknown, ApiError>({
    mutationFn: () => entrar(doc.documento, senha, manter),
    onSuccess: () => router.replace("/mensalista"),
  });
  // Um 401 sem texto traria a mensagem de sessão expirada, que não faz sentido no login.
  const erro = login.error && (login.error.kind === "unauthorized" ? ERRO_LOGIN : login.error.message);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    setSemSenha(!senha);
    if (doc.validar() && senha) login.mutate();
  }

  return (
    <Conteudo>
      <Centro>
        <Logo />
        <Legenda>Área do mensalista</Legenda>
      </Centro>
      {aviso && <InlineNotice>{aviso}</InlineNotice>}
      <Formulario noValidate onSubmit={enviar}>
        {doc.campos}
        <Input
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={senha}
          error={semSenha ? "Informe a senha." : undefined}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Checkbox label="Manter conectado neste aparelho" checked={manter} onCheckedChange={setManter} />
        {erro && <ErrorBanner role="alert">{erro}</ErrorBanner>}
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? "Entrando…" : "Entrar"}
        </Button>
      </Formulario>
      <TextoLink $centro href="/mensalista/esqueci-senha">
        Esqueci a senha
      </TextoLink>
    </Conteudo>
  );
}

export function EsqueciTela() {
  const doc = useDocumento();
  const envio = useMutation<void, ApiError>({ mutationFn: () => esqueciSenha(doc.documento) });

  if (envio.isSuccess) {
    return (
      <Conteudo>
        <TituloTela>Confira seu e-mail</TituloTela>
        <Legenda role="status">
          Se houver uma conta com esse documento, enviamos um link para o e-mail cadastrado. O link vale 1 hora e pode ser usado uma vez.
        </Legenda>
        <BotaoLink $secundario href="/mensalista/login">
          Voltar ao login
        </BotaoLink>
      </Conteudo>
    );
  }
  return (
    <Conteudo>
      <TextoLink href="/mensalista/login">‹ Voltar</TextoLink>
      <TituloTela>Esqueci a senha</TituloTela>
      <Legenda>Enviamos um link para o e-mail da sua conta. Ele vale 1 hora.</Legenda>
      <Formulario
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (doc.validar()) envio.mutate();
        }}
      >
        {doc.campos}
        {envio.error && <ErrorBanner role="alert">{envio.error.message}</ErrorBanner>}
        <Button type="submit" disabled={envio.isPending}>
          {envio.isPending ? "Enviando…" : "Enviar link"}
        </Button>
      </Formulario>
    </Conteudo>
  );
}

function LinkInvalido() {
  return (
    <Conteudo>
      <TituloTela>Link indisponível</TituloTela>
      <Legenda>Este link é inválido, já foi usado ou venceu. Peça um novo.</Legenda>
      <BotaoLink href="/mensalista/esqueci-senha">Pedir novo link</BotaoLink>
      <BotaoLink $secundario href="/mensalista/login">
        Ir para o login
      </BotaoLink>
    </Conteudo>
  );
}

// Serve para criar e para redefinir: quem decide é a API (`possuiSenha`), qualquer que seja a rota do link.
export function SenhaPeloLinkTela({ token }: { token: string }) {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [repeticao, setRepeticao] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const acesso = useQuery({
    queryKey: ["mensalista", "acesso", token],
    queryFn: () => consultarAcesso(token),
    enabled: Boolean(token),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const redefinir = acesso.data?.possuiSenha === true;
  const envio = useMutation<boolean, ApiError>({
    // Devolve se a pessoa já entrou no app.
    mutationFn: async () => {
      if (!redefinir) return (await criarSenha(token, senha)).autenticado;
      await redefinirSenha(token, senha);
      return false;
    },
    onSuccess: (autenticado) => {
      if (autenticado) router.replace("/mensalista");
      else if (redefinir) router.replace("/mensalista/login?senha=redefinida");
    },
  });

  if (!token) return <LinkInvalido />;
  if (!acesso.data) {
    if (acesso.error && ["validation", "not_found", "unauthorized"].includes(acesso.error.kind)) return <LinkInvalido />;
    return (
      <Conteudo>
        {acesso.error ? <Falha mensagem={acesso.error.message} onTentar={() => void acesso.refetch()} /> : <Carregando />}
      </Conteudo>
    );
  }
  if (envio.data === false && !redefinir) {
    return (
      <Conteudo>
        <TituloTela>Senha criada</TituloTela>
        <Legenda role="status">Ainda não há contrato aceito neste documento. Depois de aceitar o contrato, entre com a sua senha.</Legenda>
        <BotaoLink href="/mensalista/login">Ir para o login</BotaoLink>
      </Conteudo>
    );
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const resultado = novaSenhaSchema.safeParse({ senha, repeticao });
    setErros(errosPorCampo(resultado));
    if (resultado.success) envio.mutate();
  }

  const { nome, documentoMascarado, emailMascarado } = acesso.data;
  return (
    <Conteudo>
      <TituloTela>{redefinir ? "Redefina sua senha" : "Crie sua senha"}</TituloTela>
      <Cartao>
        <strong>{nome}</strong>
        <Legenda>
          {documentoMascarado} · {emailMascarado}
        </Legenda>
        <Legenda>
          {redefinir
            ? "Todos os aparelhos conectados serão desconectados."
            : "Com ela você acompanha a mensalidade, vê seu carro no pátio e paga por PIX."}
        </Legenda>
      </Cartao>
      <Formulario noValidate onSubmit={enviar}>
        <Input label="Nova senha" type="password" autoComplete="new-password" value={senha} error={erros.senha} onChange={(e) => setSenha(e.target.value)} />
        <Input
          label="Repita a senha"
          type="password"
          autoComplete="new-password"
          value={repeticao}
          error={erros.repeticao}
          onChange={(e) => setRepeticao(e.target.value)}
        />
        <PasswordRequirements value={senha} rules={REGRA_SENHA} />
        {envio.error && <ErrorBanner role="alert">{envio.error.message}</ErrorBanner>}
        <Button type="submit" disabled={envio.isPending}>
          {envio.isPending ? "Salvando…" : redefinir ? "Redefinir senha" : "Criar senha e entrar"}
        </Button>
      </Formulario>
    </Conteudo>
  );
}
