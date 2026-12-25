function ok(res, data, message) {
  const payload = { data: data === undefined ? null : data };
  if (message) payload.message = message;
  return res.status(200).json(payload);
}

function okPage(res, data, meta) {
  return res.status(200).json({
    data: Array.isArray(data) ? data : [],
    meta,
  });
}

function created(res, data, message) {
  const payload = { data: data === undefined ? null : data };
  if (message) payload.message = message;
  return res.status(201).json(payload);
}

function noContent(res) {
  return res.status(204).send();
}

module.exports = { ok, okPage, created, noContent };
