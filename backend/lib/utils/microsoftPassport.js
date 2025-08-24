import passport from "passport";
import { Strategy as MicrosoftStrategy } from 'passport-microsoft';
import dotenv from 'dotenv'

dotenv.config();

passport.use(new MicrosoftStrategy(
    {
        clientID: process.env.MICROSOFT_CLIENT_ID,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
        callbackURL: process.env.NODE_ENV === 'production' 
            ? "https://sistemagfc-1.onrender.com/api/ma/callback"
            : "http://localhost:5000/api/ma/callback",
        passReqToCallback: true,
        scope: ['user.read', 'openid', 'profile', 'email']
    },
    function (request, accessToken, refreshToken, profile, done){
        //return done(err,profile)
        console.log(profile);
        return done(null,profile);
    }
));

passport.serializeUser((user,done)=>{
    done(null,user);
});

passport.deserializeUser((user,done)=>{
    done(null,user);
});