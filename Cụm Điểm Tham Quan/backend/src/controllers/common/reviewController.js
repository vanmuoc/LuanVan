const service = require('../../services/common/reviewService');
const publicService = require('../../services/common/reviewPublicService');
const { ok, okPage, created } = require('../../shared/http/respond');

const khEligibility = async (req, res) => ok(res, await service.getEligibility(req.auth.kh_ma, req.query));
const khCreate = async (req, res) => created(
  res, await service.createReview(req.auth.kh_ma, req.body), 'Cảm ơn bạn đã gửi đánh giá'
);

const kdlList = async (req, res) => {
  const { items, meta } = await service.listKdlReviews(req.auth.kdl_ma, req.query);
  return okPage(res, items, meta);
};
const kdlReply = async (req, res) => ok(
  res, await service.replyReview(req.auth.kdl_ma, req.params.token, req.body), 'Đã gửi phản hồi đánh giá'
);

const publicList = async (req, res) => ok(
  res, await publicService.listPublic(req.params.type, req.params.slug, req.query)
);

module.exports = { khEligibility, khCreate, kdlList, kdlReply, publicList };
