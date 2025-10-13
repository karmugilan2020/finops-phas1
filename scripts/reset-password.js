const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function resetPassword() {
  try {
    const email = 'karmugilan.k@yozytech.com';
    const newPassword = 'password123'; // Simple password for testing

    console.log('🔐 Resetting password...\n');

    // Find user
    const user = await prisma.user.findFirst({
      where: { email },
    });

    if (!user) {
      console.log(`❌ User not found: ${email}`);
      return;
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashedPassword },
    });

    console.log('✅ Password reset successful!\n');
    console.log('📧 Login Credentials:');
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${newPassword}`);
    console.log('\n🌐 Login URL: http://localhost:3000/login');
    console.log('\n📝 Next Steps:');
    console.log('   1. Go to http://localhost:3000/login');
    console.log('   2. Log in with the credentials above');
    console.log('   3. Go to Settings: http://localhost:3000/settings');
    console.log('   4. Click "Collect Data" next to "Yozy-FINOPS" credential');
    console.log('   5. Wait for collection to complete');
    console.log('   6. View dashboard: http://localhost:3000/clouds/aws\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();
