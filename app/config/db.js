const Sequelize = require("sequelize");

const { DATABASE_URL } = process.env;

const sequelize = new Sequelize(DATABASE_URL, {
  dialect: "postgres",
  define: {
    freezeTableName: true,
  },
  logging: false,
  pool: {
    max: 10,
    min: 0,
    idle: 10000,
    acquire: 30000,
  },
});

const connectDb = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("• Database connection established successfully");
    console.log("• Models synchronized successfully");
  } catch (error) {
    console.error("Unable to connect to database:", error);
    process.exit(1);
  }
};

module.exports = { connectDb, sequelize };
