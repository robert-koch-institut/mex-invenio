export const CardValue = ({
  className,
  children,
}) => {
  const classes = [
    "card-prop-value",
    className
  ].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {children}
    </div>
  );
};
