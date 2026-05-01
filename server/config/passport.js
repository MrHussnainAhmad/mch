const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { googleClientId, googleClientSecret, googleCallbackUrl, jwtSecret } = require('./env');

passport.use(
  new GoogleStrategy(
    {
      clientID: googleClientId,
      clientSecret: googleClientSecret,
      callbackURL: googleCallbackUrl,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) return done(new Error('Google account has no email'));

        let user = await User.findOne({ googleId: profile.id });
        if (!user) {
          user = await User.create({
            googleId: profile.id,
            name: profile.displayName || email,
            email,
            avatar: profile.photos?.[0]?.value || '',
          });
        }

        const token = jwt.sign(
          {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            role: user.role,
          },
          jwtSecret,
          { expiresIn: '7d' }
        );

        return done(null, { user, token });
      } catch (error) {
        return done(error);
      }
    }
  )
);

module.exports = passport;
