// Sign in, sign up and password recovery.
import React from 'react';
import {Hash, ShieldCheck, X, LockKeyhole, Eye, EyeOff, Mail, UserRound} from 'lucide-react';
import {pendingBotInstall} from '../bot-install-links.js';
import {AccountVerificationDialog} from '../account-verification-dialog.jsx';
import {AuthBackdrop, PasskeySignIn} from '../auth-page.jsx';
import {BirthDate} from '../birth-date.jsx';
import {InviteHeader, InviteAccept, inviteBannerStyle, rememberPendingInvite} from '../invite-page.jsx';
import {EmailVerification} from '../email-verification.jsx';
import authCopy from '../../content/account-pages.json';
import {notifyAccountChange} from '../account-changes.js';
import {Logo} from './common.jsx';
import {SiteLink, goTo} from './navigation.jsx';

// Password recovery always works from an email address (never a username): request a link, or enter the code from it.
export function PasswordRecoveryPage({ mode }) {
  const linked = React.useMemo(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get("token") || "", code = params.get("code") || "";
    return /^[\w-]{43}$/.test(token) && /^\d{6}$/.test(code) ? { token, code } : null;
  }, []);
  const [step, setStep] = React.useState(mode === "reset" ? (linked ? "checking" : "invalid") : "email");
  const [token, setToken] = React.useState(""), [email, setEmail] = React.useState("");
  const [busy, setBusy] = React.useState(false), [message, setMessage] = React.useState("");
  const call = async (path, body) => {
    const response = await fetch(`/api/account/recovery/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "This reset link is invalid or has expired.");
    return data;
  };
  React.useEffect(() => {
    if (!linked) return;
    history.replaceState(null, "", location.pathname);
    call("verify", linked).then(data => { setToken(data.token); setStep("password") }).catch(error => { setMessage(error.message); setStep("invalid") });
  }, [linked]);
  const submit = async event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setMessage("");
    try {
      if (step === "email") {
        const value = String(form.email || "").trim();
        if (!value.includes("@")) throw new Error("Enter the email address on your account. A username can't be used to reset a password.");
        setToken((await call("start", { email: value })).token); setEmail(value); setStep("sent");
      } else if (step === "sent") {
        setToken((await call("verify", { token, code: String(form.code || "").trim() })).token); setStep("password");
      } else if (step === "password") {
        if (form.password !== form.confirm) throw new Error("The passwords don't match.");
        await call("finish", { token, password: form.password }); setStep("done");
      }
    } catch (error) { setMessage(error.message) } finally { setBusy(false) }
  };
  const copy = {
    email: ["Forgot your password?", "Enter the email address on your account and we'll send you a link to reset your password."],
    sent: ["Check your email", `If ${email} belongs to an account, we've sent a reset link. It expires in 10 minutes. You can also enter the code from the email.`],
    checking: ["Checking your link…", "One moment."],
    password: ["Choose a new password", "Use at least 8 characters. You'll be signed out on your other devices."],
    done: ["Password changed", "Your password has been reset. You can now sign in."],
    invalid: ["Link expired", "This reset link is invalid or has expired. Request a new one."],
  }[step];
  return (
    <main className="auth-page recovery-page">
      <AuthBackdrop/>
      <SiteLink className="auth-brand" href="/"><img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></SiteLink>
      <section className="auth-card">
        <div className="auth-logo"><Logo large /></div>
        <h1>{copy[0]}</h1>
        <p>{copy[1]}</p>
        {["email", "sent", "password"].includes(step) && (
          <form onSubmit={submit} key={step}>
            {step === "email" && <AuthField label="Email address" type="email" name="email" placeholder={authCopy.you_example_com} icon={Mail} autoComplete="email" autoFocus />}
            {step === "sent" && <AuthField label="Code from the email" name="code" placeholder="XXXX-XXXX" icon={ShieldCheck} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength="12" />}
            {step === "password" && <>
              <AuthField label="New password" type="password" name="password" placeholder={authCopy["at_least_8_characters"]} icon={LockKeyhole} autoComplete="new-password" minLength="8" />
              <AuthField label="Confirm new password" type="password" name="confirm" placeholder="Repeat your new password" icon={LockKeyhole} autoComplete="new-password" minLength="8" />
            </>}
            {message && <p className="auth-message auth-error" role="alert">{message}</p>}
            <button className="auth-submit" disabled={busy}>{busy ? "Please wait…" : step === "email" ? "Send reset link" : step === "sent" ? "Continue" : "Reset password"}</button>
          </form>
        )}
        {step === "invalid" && message && <p className="auth-message auth-error" role="alert">{message}</p>}
        <p className="auth-switch">
          {step === "done" ? <SiteLink href="/login">Back to sign in</SiteLink> : step === "invalid" ? <SiteLink href="/forgot-password">Request a new link</SiteLink> : <SiteLink href="/login">Back to sign in</SiteLink>}
        </p>
      </section>
    </main>
  );
}

function AuthField({
  label,
  type = "text",
  name,
  placeholder,
  icon: Icon,
  autoComplete,
  required = true,
  ...inputProps
}) {
  const [visible, setVisible] = React.useState(false);
  const password = type === "password";
  return (
    <label className="auth-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      <div>
        <Icon size={18} />
        <input
          name={name}
          type={password && visible ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          {...inputProps}
        />
        {password && (
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </label>
  );
}

export function AuthPage({ mode, invite = null }) {
  const pendingGift=sessionStorage.getItem('mooted:pending-gift');
  const developerNext=new URLSearchParams(location.search).get('next');
  const installNext=developerNext?.startsWith('/channels/@me?')&&pendingBotInstall(new URLSearchParams(developerNext.split('?')[1]));
  const destination=invite?'/channels/@me':pendingGift&&/^(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(pendingGift)?'/gift/'+pendingGift:developerNext&&(/^\/(?:developers|support|bugs)(?:[/?]|$)/.test(developerNext)||/^\/template\/[\w-]+$/.test(developerNext))?developerNext:installNext?developerNext:'/channels/@me';
  const addingAccount=new URLSearchParams(location.search).get('addAccount')==='1';
  const register = mode === "register";
  const [recoveryOpen,setRecoveryOpen]=React.useState(false);
  const [verification,setVerification]=React.useState(null);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = React.useState(false);
  // Invite page: a signed-in visitor (already, or just now) gets the invite card with a Join button
  // instead of being sent into the app, so opening an invite link never joins by itself.
  const [checkingSession,setCheckingSession]=React.useState(Boolean(invite));
  const [inviteSignedIn,setInviteSignedIn]=React.useState(false);
  const finish=()=>{if(invite){setVerification(null);setRequiresTwoFactor(false);setInviteSignedIn(true);setCheckingSession(false);return}goTo(destination)};
  const inviteInvalid=Boolean(invite?.preview?.error);
  React.useEffect(() => {
    if(register)fetch('/api/register/verification').then(async response=>{if(response.status===200)setVerification(await response.json())}).catch(()=>{});
    fetch("/api/me")
      .then((r) => {
        if (r.ok&&!addingAccount) finish();
        else setCheckingSession(false);
      })
      .catch(() => setCheckingSession(false));
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if ("birthday" in values && !values.birthday) return setMessage("Choose your full date of birth.");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/${register ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => {
        throw new Error('The login service is unavailable. Please try again shortly.');
      });
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if(data.requiresEmailVerification){setVerification(data);return}
      if (data.requiresTwoFactor) {
        setRequiresTwoFactor(true);
        return;
      }
      if (!data.user) throw new Error('The login service returned an incomplete response. Please try again.');
      notifyAccountChange();
      finish();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };
  if(verification){const step=<EmailVerification verification={verification} onVerified={()=>{notifyAccountChange();finish()}} onRestart={()=>{setVerification(null);setMessage('')}}/>;return invite?<div className="invite-auth-verification" style={inviteBannerStyle(invite.preview)}>{step}</div>:step}
  return (
    <main className={`auth-page ${register ? "register-page" : ""}${invite ? " invite-auth-page" : ""}`} style={invite ? inviteBannerStyle(invite.preview) : undefined}>
      <AuthBackdrop/>
      <SiteLink className="auth-brand" href="/">
        <img className="mooted-wordmark" src="/mooted-white-wordmark.png" alt="Mooted"/></SiteLink>
      <section className="auth-card">
        {requiresTwoFactor ? <><h1>Two-factor authentication</h1><p>Enter the 6-digit code from your authenticator app, or one of your backup codes.</p></> : invite ? <InviteHeader preview={invite.preview}/> : <>
        <div className="auth-logo">
          <Logo large />
        </div>
        <h1>{register ? authCopy["create_your_account"] : addingAccount ? authCopy["add_an_account"] : authCopy["welcome_back"]}</h1>
        <p>
          {register
            ? authCopy["a_quieter_place_to_talk_is_just"]
            : authCopy["we_re_so_glad_to_see_you"]}
        </p>
        </>}
        {invite && inviteSignedIn ? <InviteAccept code={invite.code} preview={invite.preview} Link={SiteLink} onJoined={()=>goTo("/channels/@me")}/> : invite && (checkingSession || inviteInvalid) ? (inviteInvalid && !checkingSession ? <SiteLink className="auth-submit invite-auth-continue" href="/login">Continue to Mooted</SiteLink> : null) : <>
        <form onSubmit={submit}>
          <div className="auth-fields" hidden={requiresTwoFactor}>
          <AuthField
            label={register ? authCopy["email"] : "Email or username"}
            type={register ? "email" : "text"}
            name="email"
            placeholder={register ? authCopy.you_example_com : "you@example.com or username"}
            icon={Mail}
            autoComplete={register ? "email" : "username"}
          />
          {register && (
            <>
              <AuthField
                label="Display name"
                name="displayName"
                placeholder={authCopy.how_people_will_see_you}
                icon={UserRound}
                autoComplete="name"
              />
              <AuthField
                label="Username"
                name="username"
                placeholder={authCopy.your_unique_username}
                icon={Hash}
                autoComplete="username"
              />
            </>
          )}
          <div className="auth-password">
          <AuthField
            label={authCopy["password"]}
            type="password"
            name="password"
            placeholder={
              register ? authCopy["at_least_8_characters"] : authCopy["enter_your_password"]
            }
            icon={LockKeyhole}
            autoComplete={register ? "new-password" : "current-password"}
          />
          {!register && (
            <a
              className="forgot"
              href="/forgot-password"
              onClick={event=>{event.preventDefault();if(invite)rememberPendingInvite(invite.code);goTo("/forgot-password")}}
            >{authCopy.forgot_your_password}</a>
          )}
          </div>
          {register && (
            <BirthDate/>
          )}
          </div>
          {!register && requiresTwoFactor && (
            <AuthField
              label="Authentication or backup code"
              name="totpCode"
              placeholder="000000 or xxxxx-xxxxx"
              icon={ShieldCheck}
              autoComplete="one-time-code"
              autoFocus
              maxLength="12"
            />
          )}
          {register && (
            <label className="auth-check">
              <input type="checkbox" required />
              <span>{authCopy.i_agree_to_mooted_s}<SiteLink href="/terms">{authCopy.terms}</SiteLink>{authCopy.and_acknowledge_the}{" "}
                <SiteLink href="/privacy">{authCopy.privacy_policy}</SiteLink>{authCopy.text}</span>
            </label>
          )}
          {message && (
            <div className="auth-message auth-error" role="alert">
              <X /> {message}
            </div>
          )}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy
              ? authCopy["please_wait"]
              : register
                ? authCopy["create_account"]
                : requiresTwoFactor
                  ? authCopy["verify_and_log_in"]
                  : authCopy["log_in"]}
          </button>
          {requiresTwoFactor && <button type="button" className="auth-back" onClick={()=>{setRequiresTwoFactor(false);setMessage("")}}>Back</button>}
        </form>
        {!register && !requiresTwoFactor && <PasskeySignIn disabled={busy} onError={setMessage} onSignedIn={()=>{notifyAccountChange();finish()}}/>}
        {!requiresTwoFactor && <div className="auth-switch">
          {register ? authCopy["already_have_an_account"] : authCopy["need_an_account"]}{" "}
          {invite ? <button type="button" className="invite-auth-switch" onClick={invite.switchMode}>{register ? authCopy["log_in"] : authCopy["register"]}</button> : <SiteLink href={register ? "/login" : "/register"}>
            {register ? authCopy["log_in"] : authCopy["register"]}
          </SiteLink>}
        </div>}
        </>}
      </section>
      {recoveryOpen&&<AccountVerificationDialog flow="recovery" onClose={()=>setRecoveryOpen(false)}/>}
      <div className="auth-corner">
        <SiteLink href="/terms">{authCopy.terms}</SiteLink>
        <SiteLink href="/privacy">{authCopy.privacy}</SiteLink>
        <a href="/help" target="_blank" rel="noopener noreferrer">{authCopy.help}</a>
      </div>
    </main>
  );
}
