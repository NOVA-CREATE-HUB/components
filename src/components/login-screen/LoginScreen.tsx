import { forwardRef, useContext, useEffect, useId, useRef, useState, type ForwardedRef, type RefAttributes, type ReactElement } from "react";
import { CaretUpIcon, HandPointingIcon } from "@phosphor-icons/react/ssr";
import { toast } from "sonner";
import type { LoginScreenLink, LoginScreenProps } from "../../types/login-screen";
import { cn } from "../../utils/cn";
import { Button } from "../button/Button";
import { DotsLoader } from "../dots-loader/DotsLoader";
import { ToastDefaultsContext } from "../toast/ToastProvider";
import novaLogo from "../nova-logo/assets/seal-photo.png?no-inline";
import adinkraPattern from "./assets/adinkra-pattern.png?no-inline";
import novaBuilding from "./assets/nova-building.jpg?no-inline";
import "./styles/login-screen.css";

const SPLIT_DEFAULTS = {
  title: "NOVA CREATE HUB",
  subtitle:
    "Sign in to continue to your NOVA CREATE HUB workspace.",
  panelTitle: "Welcome back",
  loginLabel: "Access the Platform",
  footnote: "Signing in is for authorized personnel only. All access is monitored and logged.",
};

const LOGIN_ERROR_TOAST_ID = "nova-login-screen-error";

/** A footer or help link: a real anchor with an href, a button with only onClick. */
function PanelLink({ link, className }: { link: LoginScreenLink; className: string }) {
  if (link.href) {
    return (
      <a className={className} href={link.href} onClick={link.onClick}>
        {link.label}
      </a>
    );
  }

  return (
    <button type="button" className={className} onClick={link.onClick}>
      {link.label}
    </button>
  );
}

/** Full-viewport sign-in page: artwork under the fixed NOVA CREATE HUB logo on the left,
 * a navy panel with the Adinkra pattern on the right. Every string is a prop. */
function LoginScreenRender<TResult>(
    {
      variant: _variant,
      title,
      subtitle,
      backgroundImage,
      backgroundImageAlt = "",
      panelTitle,
      panelDescription,
      loginLabel,
      footnote,
      onLogin,
      loading,
      loaderColor,
      loadingLabel = "Signing in",
      loginDisabled = false,
      error,
      patternImage,
      helpLabel = "Need help?",
      scrollLabel = "Swipe up to sign in",
      helpLink,
      links,
      classNames,
      className,
      ...props
    }: LoginScreenProps<TResult>,
    ref: ForwardedRef<HTMLElement>,
  ) {
    const defaults = SPLIT_DEFAULTS;
    const resolvedTitle = title ?? defaults.title;
    const resolvedSubtitle = subtitle ?? defaults.subtitle;
    const resolvedPanelTitle = panelTitle ?? defaults.panelTitle;
    const resolvedLoginLabel = loginLabel ?? defaults.loginLabel;
    const resolvedFootnote = footnote ?? defaults.footnote;

    const resolvedDescription = panelDescription;
    const artwork = backgroundImage ?? novaBuilding;
    const pattern = patternImage === undefined ? adinkraPattern : patternImage;

    const titleId = useId();
    const [pressed, setPressed] = useState(false);
    const isLoading = loading ?? pressed;
    const [ready, setReady] = useState(!artwork);
    const sideRef = useRef<HTMLDivElement>(null);
    const toastDefaults = useContext(ToastDefaultsContext);

    // A failure is a toast, not text in the panel. The fixed id keeps a re-render or a strict-mode double effect to one toast.
    useEffect(() => {
      if (!error) return;
      setPressed(false);
      toast.error(error, { id: LOGIN_ERROR_TOAST_ID, duration: toastDefaults?.duration });
    }, [error, toastDefaults?.duration]);

    // Decoding a large artwork blocks the main thread, so the entrance waits for it.
    useEffect(() => {
      if (!artwork) {
        setReady(true);

        return undefined;
      }

      let cancelled = false;
      const image = new Image();
      image.src = artwork;

      const reveal = () => {
        if (!cancelled) requestAnimationFrame(() => setReady(true));
      };

      if (image.decode) image.decode().then(reveal, reveal);
      else reveal();

      return () => {
        cancelled = true;
      };
    }, [artwork]);

    // Phones only (the button is hidden above 900px): the panel waits below the
    // artwork, and this carries you to it for anyone who does not swipe.
    const revealPanel = () => {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      sideRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    };

    const handleLogin = () => {
      if (isLoading) return;
      setPressed(true);
      const result = onLogin?.();

      // A rejected promise means sign-in failed, so the button comes back.
      if (result) void Promise.resolve(result).catch(() => setPressed(false));
    };

    const loginButton = (
      <Button
        variant="primary"
        size="lg"
        disabled={loginDisabled || isLoading}
        aria-busy={isLoading || undefined}
        onClick={handleLogin}
        className={cn(
          "nova-login-screen__button",
          isLoading && "nova-login-screen__button--loading",
          classNames?.loginButton,
        )}
      >
        {isLoading ? (
          <DotsLoader
            size="sm"
            color={loaderColor ?? "#fff"}
            label={loadingLabel}
            className={classNames?.loader}
          />
        ) : (
          resolvedLoginLabel
        )}
      </Button>
    );

    return (
        <main
          ref={ref}
          aria-labelledby={titleId}
          className={cn(
            "nova-login-screen nova-login-screen--split",
            ready && "nova-login-screen--ready",
            classNames?.root,
            className,
          )}
          {...props}
        >
          <div className={cn("nova-login-screen__art", classNames?.frame)}>
            {artwork ? (
              <img
                className={cn("nova-login-screen__image", classNames?.image)}
                src={artwork}
                alt={backgroundImageAlt}
                draggable={false}
              />
            ) : null}
            <div className={cn("nova-login-screen__scrim", classNames?.scrim)} aria-hidden="true" />

            {/* The NOVA CREATE HUB mark is fixed on this layout: the seal and the wordmark. */}
            <div className="nova-login-screen__mark">
              <img className="nova-login-screen__mark-seal" src={novaLogo} alt="" draggable={false} />
              <span className="nova-login-screen__mark-word">NOVA CREATE HUB</span>
            </div>

            <div className={cn("nova-login-screen__headline", classNames?.headline)}>
              <h1 id={titleId} className={cn("nova-login-screen__title", classNames?.title)}>
                {resolvedTitle}
              </h1>
              {resolvedSubtitle ? (
                <p className={cn("nova-login-screen__subtitle", classNames?.subtitle)}>
                  {resolvedSubtitle}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              className={cn("nova-login-screen__swipe", classNames?.swipe)}
              aria-label={scrollLabel}
              onClick={revealPanel}
            >
              <span className="nova-login-screen__swipe-trail" aria-hidden="true">
                <CaretUpIcon size={14} weight="bold" />
                <CaretUpIcon size={14} weight="bold" />
              </span>
              <HandPointingIcon
                className="nova-login-screen__swipe-hand"
                size={30}
                weight="duotone"
                aria-hidden="true"
              />
              <span className="nova-login-screen__swipe-label">{scrollLabel}</span>
            </button>
          </div>

          <div ref={sideRef} className={cn("nova-login-screen__side", classNames?.panel)}>
            {pattern ? (
              <img
                className={cn("nova-login-screen__pattern", classNames?.pattern)}
                src={pattern}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
            ) : null}

            <div className="nova-login-screen__side-content">
              <h2 className={cn("nova-login-screen__panel-title", classNames?.panelTitle)}>
                {resolvedPanelTitle}
              </h2>
              {resolvedDescription ? (
                <p className={cn("nova-login-screen__panel-description", classNames?.panelDescription)}>
                  {resolvedDescription}
                </p>
              ) : null}
              {loginButton}
              {resolvedFootnote ? (
                <p className={cn("nova-login-screen__footnote", classNames?.footnote)}>
                  {resolvedFootnote}
                </p>
              ) : null}
              {helpLink ? (
                <p className={cn("nova-login-screen__help", classNames?.help)}>
                  <span>{helpLabel}</span>
                  <span aria-hidden="true">·</span>
                  <PanelLink link={helpLink} className="nova-login-screen__help-link" />
                </p>
              ) : null}
              {links && links.length > 0 ? (
                <nav aria-label="Policies" className={cn("nova-login-screen__links", classNames?.links)}>
                  {links.map((link, index) => (
                    // Labels can be nodes, so the position is the identity.
                    <PanelLink key={index} link={link} className="nova-login-screen__link" />
                  ))}
                </nav>
              ) : null}
            </div>
          </div>
        </main>
    );
}

// SAFETY: forwardRef erases the result generic; the render function only observes promise settlement.
export const LoginScreen = /* @__PURE__ */ forwardRef(LoginScreenRender) as <TResult>(props: LoginScreenProps<TResult> & RefAttributes<HTMLElement>) => ReactElement;
