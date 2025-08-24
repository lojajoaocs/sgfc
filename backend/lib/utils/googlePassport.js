import passport from "passport";
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import dotenv from 'dotenv'

dotenv.config();

passport.use(new GoogleStrategy(
    {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.NODE_ENV === 'production' 
            ? "https://sistemagfc-1.onrender.com/api/ga/callback"
            : "http://localhost:5000/api/ga/callback",
        passReqToCallback: true,
        scope: ['profile', 'email']
    },
    function (request, accessToken, refreshToken, profile, done){
        //return done(err,profile)
        //console.log(profile);
        return done(null,profile);
    }
));

passport.serializeUser((user,done)=>{
    done(null,user);
});

passport.deserializeUser((user,done)=>{
    done(null,user);
});