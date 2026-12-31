package com.ureoelh.starland;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

/** Optional device-local game speech. Installed offline English voices only.
 *  No microphone, remote speech service, saved text, or arbitrary JavaScript API. */
final class LocalCityVoice {
    interface Result { void done(String id,String status); }
    private static final class Request {
        final String id,text; final long seed; final float pitch,rate,volume; final Result callback;
        Request(String id,String text,long seed,float pitch,float rate,float volume,Result callback){this.id=id;this.text=text;this.seed=seed;this.pitch=pitch;this.rate=rate;this.volume=volume;this.callback=callback;}
    }
    private final Context context;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean initializing,ready,destroyed;
    private Request requested;
    private String nativeId="";
    private long generation;

    LocalCityVoice(Context context){this.context=context.getApplicationContext();}
    void speak(String id,String text,long seed,float pitch,float rate,float volume,Result callback){
        stop(null);
        if(destroyed||text==null||text.isEmpty()||volume<=0){callback.done(id,"unavailable");return;}
        requested=new Request(id,text,seed,pitch,rate,volume,callback);
        if(ready){start();return;}
        if(initializing)return;
        initializing=true;
        try{tts=new TextToSpeech(context,status->ui.post(()->initialized(status)));}
        catch(Exception ex){initializing=false;complete("unavailable");}
    }
    private void initialized(int status){
        initializing=false;if(destroyed||tts==null)return;
        if(status!=TextToSpeech.SUCCESS){complete("unavailable");try{tts.shutdown();}catch(Exception ignored){}tts=null;return;}
        ready=true;
        try{
            tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                @Override public void onStart(String id){}
                @Override public void onDone(String id){ui.post(()->finishIfCurrent(id,"completed"));}
                @Override public void onError(String id){ui.post(()->finishIfCurrent(id,"error"));}
                @Override public void onError(String id,int code){onError(id);}
                @Override public void onStop(String id,boolean interrupted){ui.post(()->finishIfCurrent(id,"stopped"));}
            });
            start();
        }catch(Exception ex){complete("unavailable");}
    }
    private void start(){
        final Request r=requested;if(r==null||!ready||tts==null||destroyed)return;
        try{
            Set<Voice> available=tts.getVoices();List<Voice> voices=new ArrayList<>();
            if(available!=null)for(Voice v:available){
                if(v==null||v.isNetworkConnectionRequired()||v.getLocale()==null||!"en".equalsIgnoreCase(v.getLocale().getLanguage()))continue;
                Set<String> features=v.getFeatures();if(features!=null&&features.contains("notInstalled"))continue;
                voices.add(v);
            }
            voices.sort(Comparator.comparing(Voice::getName).thenComparing(v->v.getLocale().toLanguageTag()));
            if(voices.isEmpty()){complete("unavailable");return;}
            Voice voice=voices.get((int)Math.floorMod(r.seed,(long)voices.size()));
            if(tts.setVoice(voice)!=TextToSpeech.SUCCESS||tts.setPitch(r.pitch)!=TextToSpeech.SUCCESS||tts.setSpeechRate(r.rate)!=TextToSpeech.SUCCESS){complete("unavailable");return;}
            Bundle params=new Bundle();params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME,r.volume);
            nativeId="city-voice-"+(++generation)+"-"+r.id;
            if(tts.speak(r.text,TextToSpeech.QUEUE_FLUSH,params,nativeId)!=TextToSpeech.SUCCESS)complete("error");
        }catch(Exception ex){complete("unavailable");}
    }
    private void finishIfCurrent(String id,String status){if(!destroyed&&id!=null&&id.equals(nativeId))complete(status);}
    private void complete(String status){Request r=requested;requested=null;nativeId="";if(r!=null)r.callback.done(r.id,status);}
    void stop(String id){if(id!=null&&(requested==null||!id.equals(requested.id)))return;Request old=requested;requested=null;nativeId="";if(tts!=null)try{tts.stop();}catch(Exception ignored){}if(old!=null)old.callback.done(old.id,"stopped");}
    void destroy(){destroyed=true;stop(null);if(tts!=null)try{tts.shutdown();}catch(Exception ignored){}tts=null;ready=false;initializing=false;}
}
