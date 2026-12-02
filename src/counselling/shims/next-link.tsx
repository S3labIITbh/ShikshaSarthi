// Minimal stand-in for next/link so the original Counselling-Tutor components run
// unchanged under React Router.
import React from "react";
import { Link as RouterLink } from "react-router-dom";

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

const Link = React.forwardRef<HTMLAnchorElement, Props>(function Link(
  { href, prefetch: _prefetch, scroll: _scroll, replace, children, ...rest },
  ref
) {
  if (/^(https?:|mailto:|tel:)/.test(href)) {
    return (
      <a ref={ref} href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <RouterLink ref={ref} to={href} replace={replace} {...rest}>
      {children}
    </RouterLink>
  );
});

export default Link;
