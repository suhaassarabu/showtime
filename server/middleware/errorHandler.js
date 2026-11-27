module.exports = {
  notFound: (req, res) => res.status(404).json({ error: 'Not found: ' + req.originalUrl }),
  handler: (err, req, res, next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
  }
};
