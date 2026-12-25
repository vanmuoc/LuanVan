function validate(validatorFn) {
  return (req, _res, next) => {
    try {
      req.body = validatorFn(req.body || {});
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { validate };
