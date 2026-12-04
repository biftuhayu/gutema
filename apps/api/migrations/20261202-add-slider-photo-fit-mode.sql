ALTER TABLE `blog_slider_photos`
  ADD COLUMN `fitMode` varchar(8) NOT NULL DEFAULT 'fit';

ALTER TABLE `posts`
  ADD COLUMN `sliderPhotoFitMode` varchar(8) NOT NULL DEFAULT 'fit';
