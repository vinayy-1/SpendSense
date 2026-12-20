const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const { getCurrentMonth } = require('./utils/date');

const DEMO_EMAIL = 'demo@spendsense.app';
const DEMO_PASSWORD = 'DemoPassword1';

function buildMonthDate(monthsAgo, day) {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day, 12, 0, 0));
  return d;
}

function getSampleTransactions(userId) {
  const entries = [
    // Current month (shows warning & exceeded budgets nicely)
    { title: 'Monthly Salary', amount: 4800, type: 'income', category: 'Salary', monthsAgo: 0, day: 1, paymentMethod: 'Bank Transfer', notes: 'Primary employer payroll' },
    { title: 'Freelance UI Audit', amount: 650, type: 'income', category: 'Freelance', monthsAgo: 0, day: 9, paymentMethod: 'Bank Transfer', notes: 'Landing page UX review' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 0, day: 2, paymentMethod: 'Bank Transfer', notes: 'Monthly lease payment' },
    { title: 'Electricity & Internet', amount: 138.4, type: 'expense', category: 'Utilities', monthsAgo: 0, day: 5, paymentMethod: 'Card', notes: 'Fiber + utility bill' },
    { title: 'Weekly Groceries', amount: 162.5, type: 'expense', category: 'Food', monthsAgo: 0, day: 4, paymentMethod: 'Card', notes: 'Fresh produce & pantry' },
    { title: 'Team Lunch & Coffee', amount: 94.8, type: 'expense', category: 'Food', monthsAgo: 0, day: 8, paymentMethod: 'Card', notes: 'Downtown cafe' },
    { title: 'Supermarket Restock', amount: 198.2, type: 'expense', category: 'Food', monthsAgo: 0, day: 13, paymentMethod: 'Card', notes: 'Bulk household groceries' },
    { title: 'Metro Pass & Fuel', amount: 112.0, type: 'expense', category: 'Transport', monthsAgo: 0, day: 6, paymentMethod: 'Card', notes: 'Monthly transit pass' },
    { title: 'Airport Rideshare', amount: 58.6, type: 'expense', category: 'Transport', monthsAgo: 0, day: 12, paymentMethod: 'UPI', notes: 'Round-trip cab fare' },
    { title: 'Streaming & Cinema', amount: 74.99, type: 'expense', category: 'Entertainment', monthsAgo: 0, day: 7, paymentMethod: 'Card', notes: 'Subscriptions + movie night' },
    { title: 'Concert Tickets', amount: 145.0, type: 'expense', category: 'Entertainment', monthsAgo: 0, day: 14, paymentMethod: 'Card', notes: 'Weekend live show' },
    { title: 'Running Shoes', amount: 129.99, type: 'expense', category: 'Shopping', monthsAgo: 0, day: 10, paymentMethod: 'Card', notes: 'Online sports store' },
    { title: 'Pharmacy & Checkup', amount: 85.0, type: 'expense', category: 'Healthcare', monthsAgo: 0, day: 11, paymentMethod: 'Card', notes: 'Annual clinic copay' },
    { title: 'Online TypeScript Course', amount: 49.0, type: 'expense', category: 'Education', monthsAgo: 0, day: 3, paymentMethod: 'Card', notes: 'Professional development' },

    // Previous 5 months for 6-month trend chart
    { title: 'Monthly Salary', amount: 4800, type: 'income', category: 'Salary', monthsAgo: 1, day: 1, paymentMethod: 'Bank Transfer' },
    { title: 'Dividend Payout', amount: 220, type: 'income', category: 'Investment', monthsAgo: 1, day: 18, paymentMethod: 'Bank Transfer' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 1, day: 2, paymentMethod: 'Bank Transfer' },
    { title: 'Groceries & Dining', amount: 410.5, type: 'expense', category: 'Food', monthsAgo: 1, day: 12, paymentMethod: 'Card' },
    { title: 'Utilities Bundle', amount: 129.0, type: 'expense', category: 'Utilities', monthsAgo: 1, day: 6, paymentMethod: 'Card' },
    { title: 'Commute & Rides', amount: 142.3, type: 'expense', category: 'Transport', monthsAgo: 1, day: 15, paymentMethod: 'Card' },
    { title: 'Weekend Trip', amount: 320.0, type: 'expense', category: 'Entertainment', monthsAgo: 1, day: 22, paymentMethod: 'Card' },

    { title: 'Monthly Salary', amount: 4650, type: 'income', category: 'Salary', monthsAgo: 2, day: 1, paymentMethod: 'Bank Transfer' },
    { title: 'Freelance API Work', amount: 480, type: 'income', category: 'Freelance', monthsAgo: 2, day: 14, paymentMethod: 'Bank Transfer' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 2, day: 2, paymentMethod: 'Bank Transfer' },
    { title: 'Groceries & Dining', amount: 390.2, type: 'expense', category: 'Food', monthsAgo: 2, day: 11, paymentMethod: 'Card' },
    { title: 'Electricity & Water', amount: 121.4, type: 'expense', category: 'Utilities', monthsAgo: 2, day: 7, paymentMethod: 'Card' },
    { title: 'Shopping & Gear', amount: 245.0, type: 'expense', category: 'Shopping', monthsAgo: 2, day: 19, paymentMethod: 'Card' },
    { title: 'Dental Checkup', amount: 160.0, type: 'expense', category: 'Healthcare', monthsAgo: 2, day: 25, paymentMethod: 'Card' },

    { title: 'Monthly Salary', amount: 4650, type: 'income', category: 'Salary', monthsAgo: 3, day: 1, paymentMethod: 'Bank Transfer' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 3, day: 2, paymentMethod: 'Bank Transfer' },
    { title: 'Groceries & Dining', amount: 440.0, type: 'expense', category: 'Food', monthsAgo: 3, day: 14, paymentMethod: 'Card' },
    { title: 'Transit & Fuel', amount: 135.0, type: 'expense', category: 'Transport', monthsAgo: 3, day: 16, paymentMethod: 'Card' },
    { title: 'Utilities Bundle', amount: 132.5, type: 'expense', category: 'Utilities', monthsAgo: 3, day: 8, paymentMethod: 'Card' },
    { title: 'Books & Courses', amount: 95.0, type: 'expense', category: 'Education', monthsAgo: 3, day: 20, paymentMethod: 'Card' },

    { title: 'Monthly Salary', amount: 4650, type: 'income', category: 'Salary', monthsAgo: 4, day: 1, paymentMethod: 'Bank Transfer' },
    { title: 'Bonus Payout', amount: 900, type: 'income', category: 'Salary', monthsAgo: 4, day: 21, paymentMethod: 'Bank Transfer' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 4, day: 2, paymentMethod: 'Bank Transfer' },
    { title: 'Groceries & Dining', amount: 375.8, type: 'expense', category: 'Food', monthsAgo: 4, day: 10, paymentMethod: 'Card' },
    { title: 'Electronics Upgrade', amount: 499.0, type: 'expense', category: 'Shopping', monthsAgo: 4, day: 18, paymentMethod: 'Card' },
    { title: 'Utilities Bundle', amount: 118.0, type: 'expense', category: 'Utilities', monthsAgo: 4, day: 6, paymentMethod: 'Card' },

    { title: 'Monthly Salary', amount: 4500, type: 'income', category: 'Salary', monthsAgo: 5, day: 1, paymentMethod: 'Bank Transfer' },
    { title: 'Apartment Rent', amount: 1450, type: 'expense', category: 'Housing', monthsAgo: 5, day: 2, paymentMethod: 'Bank Transfer' },
    { title: 'Groceries & Dining', amount: 405.0, type: 'expense', category: 'Food', monthsAgo: 5, day: 13, paymentMethod: 'Card' },
    { title: 'Commute & Rides', amount: 128.0, type: 'expense', category: 'Transport', monthsAgo: 5, day: 16, paymentMethod: 'Card' },
    { title: 'Utilities Bundle', amount: 124.0, type: 'expense', category: 'Utilities', monthsAgo: 5, day: 9, paymentMethod: 'Card' },
    { title: 'Movies & Events', amount: 110.0, type: 'expense', category: 'Entertainment', monthsAgo: 5, day: 23, paymentMethod: 'Card' },
  ];

  return entries.map((entry) => ({
    user: userId,
    title: entry.title,
    amount: entry.amount,
    type: entry.type,
    category: entry.category,
    date: buildMonthDate(entry.monthsAgo, entry.day),
    paymentMethod: entry.paymentMethod,
    notes: entry.notes || '',
  }));
}

async function seed() {
  try {
    await connectDB(env.mongoUri);

    let user = await User.findOne({ email: DEMO_EMAIL });
    if (!user) {
      user = await User.create({
        name: 'Alex Morgan',
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        currency: 'USD',
      });
      console.log(`[seed] Created demo user: ${DEMO_EMAIL}`);
    } else {
      console.log(`[seed] Demo user already exists: ${DEMO_EMAIL} (refreshing sample data)`);
    }

    await Promise.all([
      Transaction.deleteMany({ user: user._id }),
      Budget.deleteMany({ user: user._id }),
    ]);

    const transactions = getSampleTransactions(user._id);
    await Transaction.insertMany(transactions);

    const currentMonth = getCurrentMonth();
    const budgets = [
      { user: user._id, category: 'Food', month: currentMonth, limitAmount: 500 }, // warning (~91%)
      { user: user._id, category: 'Housing', month: currentMonth, limitAmount: 1500 }, // on track (~96% -> warning!)
      { user: user._id, category: 'Entertainment', month: currentMonth, limitAmount: 180 }, // exceeded (~122%)
      { user: user._id, category: 'Transport', month: currentMonth, limitAmount: 250 }, // on track (~68%)
      { user: user._id, category: 'Shopping', month: currentMonth, limitAmount: 200 }, // on track (~65%)
      { user: user._id, category: 'Utilities', month: currentMonth, limitAmount: 180 }, // on track (~77%)
    ];
    await Budget.insertMany(budgets);

    console.log(`[seed] Inserted ${transactions.length} transactions and ${budgets.length} budgets.`);
    console.log(`[seed] Demo login -> Email: ${DEMO_EMAIL} | Password: ${DEMO_PASSWORD}`);
  } catch (err) {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
