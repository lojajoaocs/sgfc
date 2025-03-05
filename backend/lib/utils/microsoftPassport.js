import passport from "passport";
import { Strategy as MicrosoftStrategy } from 'passport-microsoft';
import dotenv from 'dotenv'

dotenv.config();

passport.use(new MicrosoftStrategy(
    {
        clientID:process.env.MICROSOFT_CLIENT_ID,
        clientSecret:process.env.MICROSOFT_CLIENT_SECRET,
        callbackURL:"http://localhost:5000/api/ma/auth/microsoft/callback",
        passReqToCallback:true,
        scope:['user.read']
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