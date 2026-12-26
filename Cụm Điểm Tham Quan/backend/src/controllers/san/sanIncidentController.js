const service = require('../../services/san/sanIncidentRefundService');
const lookup = require('../../services/san/sanAccountLookupService');
const { ok } = require('../../shared/http/respond');

const listIncidents = async (req, res) => ok(res, await service.listIncidents(req.query));
const incidentDetail = async (req, res) => ok(res, await service.getIncidentDetail(req.params.token));
const decide = async (req, res) => ok(res, await service.decideIncident(req.params.token, req.body), 'Đã xử lý yêu cầu sự cố');
const listRefunds = async (req, res) => ok(res, await service.listRefunds(req.query));
const saveProof = async (req, res) => ok(res, await service.saveSanProof(req.params.htToken, req.body), 'Đã lưu minh chứng chuyển tiền');
const resolve = async (req, res) => ok(res, await service.resolveDispute(req.params.htToken, req.body), 'Đã phân xử khiếu nại');
const lookupAccounts = async (req, res) => ok(res, await lookup.lookup(req.query));

module.exports = { listIncidents, incidentDetail, decide, listRefunds, saveProof, resolve, lookupAccounts };
