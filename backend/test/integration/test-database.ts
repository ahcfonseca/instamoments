const url = process.env.TEST_DATABASE_URL;
if (
  !url ||
  process.env.DATABASE_URL !== url ||
  !/^postgresql:\/\/test_app:[a-f0-9]+@127\.0\.0\.1:\d+\/instamoments_test$/.test(
    url,
  )
) {
  throw new Error('Run the isolated test:integration script.');
}

export const testDatabaseUrl = url;
