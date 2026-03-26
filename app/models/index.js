const { sequelize } = require("../config/db");
const Job = require("./Job");

module.exports = {
  sequelize,
  Job,
};
