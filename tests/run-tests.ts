if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_12345';
}

import './rate-limit.test';
import './jwt.test';
import './observability.test';
import './grading.test';
import './gradebook-paste.test';
import './grade-feedback.test';
import './submission-links.test';
import './submission-feedback.test';
import './gradebook-diagnostics.test';