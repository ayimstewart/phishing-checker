globalThis.labResults = {
  "date": "2026-12-10",
  "lab": [
    {
      "case": "Normal same-origin form",
      "expected": "allowed",
      "observed": "allowed",
      "posts": 1,
      "passed": true
    },
    {
      "case": "Different-origin destination",
      "expected": "blocked",
      "observed": "blocked",
      "posts": 0,
      "passed": true
    },
    {
      "case": "Lookalike in form URL",
      "expected": "blocked",
      "observed": "blocked",
      "posts": 0,
      "passed": true
    },
    {
      "case": "Lookalike in page URL",
      "expected": "blocked",
      "observed": "blocked",
      "posts": 0,
      "passed": true
    },
    {
      "case": "Two HTTP redirects",
      "expected": "blocked",
      "observed": "blocked",
      "posts": 0,
      "passed": true
    },
    {
      "case": "Relative redirect hint",
      "expected": "allowed",
      "observed": "allowed",
      "posts": 1,
      "passed": true
    },
    {
      "case": "Direct lookalike destination",
      "expected": "blocked",
      "observed": "blocked",
      "posts": 0,
      "passed": true
    }
  ],
  "publicPages": [
    {
      "site": "GitHub",
      "url": "https://github.com/login",
      "status": 200,
      "forms": [
        {
          "destinationOrigin": "https://github.com",
          "warnings": []
        }
      ],
      "observed": true
    },
    {
      "site": "WordPress.org",
      "url": "https://login.wordpress.org/",
      "status": 200,
      "forms": [
        {
          "destinationOrigin": "https://login.wordpress.org",
          "warnings": []
        }
      ],
      "observed": true
    },
    {
      "site": "PyPI",
      "url": "https://pypi.org/account/login/",
      "status": 200,
      "forms": [
        {
          "destinationOrigin": "https://pypi.org",
          "warnings": []
        }
      ],
      "observed": true
    },
    {
      "site": "phpBB",
      "url": "https://www.phpbb.com/community/ucp.php?mode=login",
      "status": 403,
      "forms": [],
      "observed": false
    }
  ]
};
