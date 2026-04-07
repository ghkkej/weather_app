
    const apikey ="255249e35eb64c79d530418fbd4b6cce";
    const apiurl ="https://api.openweathermap.org/data/2.5/weather?units=metric&q=";

    const searchBox = document.querySelector(".search input")
    const searchBtn = document.querySelector(".search button")
    const weathericon = document.querySelector(".weather-icon")


    async function cheackWheather(city) {
        const response = await fetch(apiurl + city+`&appid=${apikey}`);
        if(response.status == 404){
            document.querySelector(".error").style.display = "block";
            document.querySelector(".weather").style.display = "none";

        }else{
            let data = await response.json();

            console.log(data)

        document.querySelector(".city").innerHTML =data.name;
        document.querySelector(".temp").innerHTML = Math.round(data.main.temp) + "°c";
        document.querySelector(".humidity").innerHTML =data.main.humidity + "%";
        document.querySelector(".wind").innerHTML =data.wind.speed + " km/h";

        if(data.weather[0].main == "Clouds"){
        weathericon.src = "image/clouds.png";
        }  

        else if(data.weather[0].main == "Clear"){
        weathericon.img.src = "image/clear.png";
        }
    
        else if(data.weather[0].main == "Rain"){
        weathericon.src = "image/rain.png";
        }

        else if(data.weather[0].main == "Drizzle"){
        weathericon.img.src = "image/drizzle.png";
        }

        else if(data.weather[0].main == "Mist"){
        weathericon.img.src = "image/mist.png";
        }
        document.querySelector(".weather").style.display = "block";
        document.querySelector(".error").style.display = "none";

} 

}


    searchBtn.addEventListener("click",()=>{
        cheackWheather(searchBox.value);

    })